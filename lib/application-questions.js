// Perguntas de escolha da solicitação de adoção: o formulário usa title e
// label; a página da solicitação usa shortTitle e summary (ou label). Os
// valores são os aceitos pelo servidor (convex/lib/validators.js).
export const APPLICATION_QUESTIONS = [
  {
    field: "experience",
    title: "Qual é a sua experiência com bichinhos?",
    shortTitle: "Experiência com bichinhos",
    options: [
      { value: "first-time", label: "É a primeira vez" },
      { value: "some", label: "Pouca experiência" },
      { value: "experienced", label: "Muita experiência" },
      {
        value: "professional",
        label: "Sou profissional da área",
        summary: "Profissional da área",
      },
    ],
  },
  {
    field: "livingSpace",
    title: "Como é a sua casa?",
    shortTitle: "Casa",
    options: [
      { value: "apartment", label: "Apartamento" },
      { value: "house-no-yard", label: "Casa sem quintal" },
      { value: "house-small-yard", label: "Casa com quintal pequeno" },
      { value: "house-large-yard", label: "Casa com quintal grande" },
      { value: "farm", label: "Propriedade rural" },
    ],
  },
  {
    field: "otherPets",
    title: "Já tem outros bichinhos em casa?",
    shortTitle: "Outros bichinhos em casa",
    options: [
      { value: "none", label: "Nenhum" },
      { value: "dogs", label: "Cachorros" },
      { value: "cats", label: "Gatos" },
      { value: "both", label: "Cachorros e gatos" },
      { value: "other", label: "Outros animais" },
    ],
  },
];

// Texto da resposta dada a uma pergunta
export function answerText(question, value) {
  const option = question.options.find((item) => item.value === value);
  return option ? (option.summary ?? option.label) : value;
}
