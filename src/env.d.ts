/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Endpoint that receives contact form submissions (e.g. a Formspree or Web3Forms URL). */
  readonly PUBLIC_FORM_ENDPOINT?: string;
}
