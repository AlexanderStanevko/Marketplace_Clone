export interface AccountDisclosureProps {
  name: string;
  pending: boolean;
  error: string | undefined;
  onSignOut: () => void;
}
