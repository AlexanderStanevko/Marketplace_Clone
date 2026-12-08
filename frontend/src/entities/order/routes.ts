export const checkoutPath = '/checkout';
export const ordersPath = '/orders';
const successPath = checkoutPath + '/success';
export const orderRoute = ordersPath + '/:orderId';
export const successRoute = successPath + '/:orderId';
export const orderPath = (id: string) => ordersPath + '/' + id;
export const purchaseSuccessPath = (id: string) => successPath + '/' + id;
