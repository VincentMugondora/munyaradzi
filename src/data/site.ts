// Single source of truth for personal details.
// Items marked TODO are placeholders that need your real information.

export const site = {
  name: 'Munyaradzi Teddy Mamu',
  displayName: 'Munyaradzi Mamu',
  role: 'Product Designer, UI/UX Designer and Graphic Designer',
  location: 'Based in Zimbabwe',
  availability: 'Open to remote & international roles',
  url: 'https://example.com', // TODO: live domain
  email: 'hello@example.com', // TODO: your real email
  linkedin: 'https://www.linkedin.com/in/your-profile', // TODO: your LinkedIn URL
  // Place the PDF at public/cv/Munyaradzi-Mamu-CV.pdf. The download link works once the file exists.
  cvPath: '/cv/Munyaradzi-Mamu-CV.pdf',
  // Contact form endpoint (Formspree, Web3Forms, etc.). Set PUBLIC_FORM_ENDPOINT in a .env file.
  formEndpoint: import.meta.env.PUBLIC_FORM_ENDPOINT ?? '',
};
