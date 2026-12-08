export type AuthPageProps = { register?: boolean };
export type AuthFieldsProps = {
  id: string;
  fields: CredentialsForm;
  errors: FormErrors;
  register: boolean;
  onChange: (field: keyof CredentialsForm, value: string) => void;
};
export type CredentialsForm = {
  displayName: string;
  email: string;
  password: string;
  confirmation: string;
};
export type FormErrors = Partial<Record<keyof CredentialsForm, string>>;
export type PasswordInputProps = {
  id: string;
  value: string;
  onChange: (value: string) => void;
  error?: string | undefined;
  register?: boolean | undefined;
  confirmation?: boolean | undefined;
};
