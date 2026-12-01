// Short list for the address form; extend as needed (ISO 3166-1 alpha-2).
export const COUNTRIES: [string, string][] = [
  ["US", "United States (US)"],
  ["CA", "Canada"],
  ["GB", "United Kingdom (UK)"],
  ["AU", "Australia"],
  ["DE", "Germany"],
  ["FR", "France"],
  ["IT", "Italy"],
  ["NL", "Netherlands"],
  ["ES", "Spain"],
  ["SE", "Sweden"],
  ["JP", "Japan"],
  ["NZ", "New Zealand"],
  ["MX", "Mexico"],
  ["BR", "Brazil"],
];

export const countryName = (code: string) => COUNTRIES.find(([c]) => c === code)?.[1] ?? code;
