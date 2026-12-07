package application

import (
	"context"
	"errors"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/catalog"
)

const (
	DefaultPage     = 1
	DefaultPageSize = 12
	MaxPage         = 10_000
	MaxPageSize     = 48
)

var ErrPagination = errors.New("invalid catalog pagination")

type Page struct {
	Items        []catalog.ProductSummary
	Number, Size int
	HasNext      bool
}

type SummaryReader interface {
	Page(ctx context.Context, offset, limit int32) ([]catalog.ProductSummary, error)
}

type Service struct{ summaries SummaryReader }

func New(summaries SummaryReader) *Service { return &Service{summaries: summaries} }

func (s *Service) List(ctx context.Context, page, size int) (Page, error) {
	if page < DefaultPage || page > MaxPage || size < 1 || size > MaxPageSize {
		return Page{}, ErrPagination
	}
	items, err := s.summaries.Page(ctx, int32((page-1)*size), int32(size+1))
	if err != nil {
		return Page{}, err
	}
	more := len(items) > size
	return Page{Items: items[:min(size, len(items))], Number: page, Size: size, HasNext: more && page < MaxPage}, nil
}
