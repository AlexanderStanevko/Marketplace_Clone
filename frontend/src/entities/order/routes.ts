export const checkoutPath = '/checkout';
export const ordersPath = '/orders';
const successPath = checkoutPath + '/success';
export const orderIdParam = 'orderId';
export const orderRoute = `${ordersPath}/:${orderIdParam}`;
export const successRoute = `${successPath}/:${orderIdParam}`;
export const orderPath = (id: string) => ordersPath + '/' + id;
export const purchaseSuccessPath = (id: string) => successPath + '/' + id;
