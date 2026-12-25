/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** the URL of the forms endpoint (server/README.md); empty until the endpoint has a host */
  readonly VITE_FORMS_ENDPOINT?: string;
}
