// Vite's `?raw` imports: the file's text (used to run the README examples as tests).
declare module '*?raw' {
  const text: string
  export default text
}
