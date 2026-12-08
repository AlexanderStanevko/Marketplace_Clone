package infrastructure

import (
	"context"
	"encoding/json"

	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/modules/checkout"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/database/dbgen"
	"github.com/AlexanderStanevko/Marketplace_Clone/backend/internal/platform/publicmedia"
)

func (s *Store) History(ctx context.Context, buyer, before string) (page checkout.Page, err error) {
	data, err := dbgen.New(s.pool).OrderHistory(ctx, dbgen.OrderHistoryParams{
		Buyer: uuid(buyer), CursorID: uuid(before), PageSize: checkout.OrderPageSize + 1,
	})
	if err != nil {
		return page, err
	}
	if err = json.Unmarshal(data, &page.Items); err != nil {
		return page, err
	}
	if len(page.Items) > checkout.OrderPageSize {
		page.Items = page.Items[:checkout.OrderPageSize]
		cursor := page.Items[len(page.Items)-1].ID
		page.NextCursor = &cursor
	}
	for i := range page.Items {
		for j := range page.Items[i].Preview {
			preview := &page.Items[i].Preview[j]
			preview.ImageURL = artworkURL(preview.ImageURL)
		}
	}
	return page, nil
}

func (s *Store) Order(ctx context.Context, buyer, id string) (detail checkout.Detail, err error) {
	data, err := dbgen.New(s.pool).OrderDetails(ctx, dbgen.OrderDetailsParams{Buyer: uuid(buyer), PurchaseID: uuid(id)})
	err = decodeOrder(data, err, &detail)
	for i := range detail.Items {
		detail.Items[i].ImageURL = artworkURL(detail.Items[i].ImageURL)
	}
	return
}

func artworkURL(path *string) *string {
	if path != nil && publicmedia.ValidPath(*path) {
		return path
	}
	return nil
}

func (s *Store) Keys(ctx context.Context, buyer, id string) (keys []checkout.Key, err error) {
	data, err := dbgen.New(s.pool).OrderKeys(ctx, dbgen.OrderKeysParams{Buyer: uuid(buyer), PurchaseID: uuid(id)})
	err = decodeOrder(data, err, &keys)
	return
}

func decodeOrder(data []byte, err error, target any) error {
	if err != nil {
		return err
	}
	if len(data) == 0 {
		return checkout.ErrOrder
	}
	return json.Unmarshal(data, target)
}
