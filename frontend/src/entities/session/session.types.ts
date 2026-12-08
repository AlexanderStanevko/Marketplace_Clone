export type Buyer = { id: string; email: string; displayName: string };
export type Session = { user: Buyer; csrfToken: string };
export type Login = { email: string; password: string };
export type Registration = Login & { displayName: string };
