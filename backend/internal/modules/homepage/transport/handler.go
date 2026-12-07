package transport

import (
	"context"
	"net/http"

	catalog "github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog/transport"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/homepage"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/httpserver"
)

const HomepagePath = "/api/v1/homepage"

type Lister interface {
	List(context.Context) ([]homepage.Section, error)
}

type sectionDTO struct {
	ID       string               `json:"id"`
	Code     string               `json:"code"`
	Type     homepage.SectionType `json:"type"`
	TitleKey *string              `json:"titleKey"`
	Status   string               `json:"status"`
	Items    any                  `json:"items"`
}

type bannerDTO struct {
	ID          string  `json:"id"`
	Title       string  `json:"title"`
	Description *string `json:"description"`
	ImagePath   string  `json:"imagePath"`
	TargetPath  string  `json:"targetPath"`
}

type response struct {
	Sections []sectionDTO `json:"sections"`
}

func Homepage(list Lister) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		if r.URL.RawQuery != "" {
			httpserver.WriteError(w, httpserver.InvalidQuery)
			return
		}
		if list == nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		sections, err := list.List(r.Context())
		if err != nil {
			httpserver.WriteError(w, httpserver.ServiceUnavailable)
			return
		}
		payload := response{Sections: make([]sectionDTO, 0, len(sections))}
		for _, section := range sections {
			payload.Sections = append(payload.Sections, mapSection(section))
		}
		httpserver.WriteJSON(w, http.StatusOK, payload)
	}
}

func mapSection(s homepage.Section) sectionDTO {
	result := sectionDTO{ID: s.ID, Code: s.Code, Type: s.Type, TitleKey: s.TitleKey, Status: s.Status}
	if s.Type == homepage.Hero {
		banners := make([]bannerDTO, 0, len(s.Banners))
		for _, b := range s.Banners {
			banners = append(banners, bannerDTO{ID: b.ID, Title: b.Title, Description: b.Description, ImagePath: b.ImagePath, TargetPath: b.TargetPath})
		}
		result.Items = banners
	} else {
		result.Items = catalog.ProductSummaries(s.Products)
	}
	return result
}
