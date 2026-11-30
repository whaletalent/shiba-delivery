export type SeedProduct = {
  name: string;
  description: string;
  priceCents: number;
  image: string;
};

export type SeedSection = { title: string; products: SeedProduct[] };

export type SeedReview = {
  customerName: string;
  rating: number;
  comment: string;
};

export type SeedRestaurant = {
  name: string;
  description: string;
  open: boolean;
  deliveryFeeCents: number;
  state: string;
  city: string;
  neighborhood: string;
  street: string;
  number: string;
  image: string;
  category: string;
  sections: SeedSection[];
  reviews: SeedReview[];
};

export const SEED_CATEGORIES = [
  { slug: "mexicana", title: "Mexicana", image: "categories/mexicana.webp" },
  { slug: "italiana", title: "Italiana", image: "categories/italiana.webp" },
  { slug: "japonesa", title: "Japonesa", image: "categories/japonesa.webp" },
  { slug: "vegana", title: "Vegana", image: "categories/vegana.webp" },
  { slug: "peruana", title: "Peruana", image: "categories/peruana.webp" },
];

const SP = { state: "SP", city: "São Paulo" };
const RJ = { state: "RJ", city: "Rio de Janeiro" };

export const SEED_RESTAURANTS: SeedRestaurant[] = [
  {
    name: "Los Sombreros",
    description:
      "Nossa missão tem sido ajudar as pessoas a alcançar seus objetivos de saúde e bem-estar. Embora tenhamos mudado ao longo dos anos, nossos valores permaneceram os mesmos.",
    open: true,
    deliveryFeeCents: 550,
    ...SP,
    street: "Melo Barreto",
    number: "1393",
    neighborhood: "Brás",
    image: "restaurants/los-sombreros.webp",
    category: "mexicana",
    sections: [
      {
        title: "Pratos Mexicanos",
        products: [
          {
            name: "Nacho Guacamole",
            description: "Tortilhas com Guacamole",
            priceCents: 1900,
            image: "products/nachosg.webp",
          },
          {
            name: "Nacho",
            description: "Tortilhas com milho",
            priceCents: 1900,
            image: "products/nachosg2.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Mariana",
        rating: 5,
        comment: "Nachos crocantes e entrega rápida.",
      },
      {
        customerName: "Carlos",
        rating: 4,
        comment: "Muito bom, o guacamole é fresquinho.",
      },
      {
        customerName: "Beatriz",
        rating: 3,
        comment: "Gostoso, mas chegou um pouco morno.",
      },
    ],
  },
  {
    name: "Ola Que Tal",
    description:
      "Para alcançar e manter essa distinção em comida e vinho, serviço, ambiente e ambiente, o restaurante ganha reputação de primeira classe por gastronomia, hospitalidade graciosa e informada, conforto e beleza que atraem clientes novos e repetidos ano após ano.",
    open: true,
    deliveryFeeCents: 550,
    ...RJ,
    street: "Rua Barata Ribeiro",
    number: "502",
    neighborhood: "Copacabana",
    image: "restaurants/ola-que-tal.webp",
    category: "mexicana",
    sections: [
      {
        title: "Pratos Mexicanos",
        products: [
          {
            name: "Burrito",
            description: "Tortilhas com Guacamole",
            priceCents: 1900,
            image: "products/bt.webp",
          },
          {
            name: "Quesadilha",
            description: "Tortilhas de queijo",
            priceCents: 2500,
            image: "products/quesa.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Rafael",
        rating: 5,
        comment: "O melhor burrito da zona sul.",
      },
      {
        customerName: "Juliana",
        rating: 4,
        comment: "Quesadilha bem recheada.",
      },
    ],
  },
  {
    name: "Bravo!",
    description:
      "Estamos empenhados em usar os melhores ingredientes em nossas receitas. Nenhum alimento deixa a nossa cozinha que nós mesmos não comeríamos.",
    open: true,
    deliveryFeeCents: 350,
    ...SP,
    street: "Rua Coperema",
    number: "250",
    neighborhood: "Jardim Jaú (Zona Leste)",
    image: "restaurants/bravo.webp",
    category: "italiana",
    sections: [
      {
        title: "Porções",
        products: [
          {
            name: "Berinjela à parmegiana",
            description: "Com arroz e fritas",
            priceCents: 7800,
            image: "products/berinjela.webp",
          },
          {
            name: "Fritas",
            description: "Bata frita com bacon",
            priceCents: 3500,
            image: "products/fritas.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Fernanda",
        rating: 5,
        comment: "Berinjela perfeita, porção farta.",
      },
      { customerName: "Lucas", rating: 4, comment: "Ótimo custo-benefício." },
      {
        customerName: "Patrícia",
        rating: 4,
        comment: "Fritas sequinhas, voltarei a pedir.",
      },
      {
        customerName: "Thiago",
        rating: 3,
        comment: "Demorou um pouco mais que o previsto.",
      },
    ],
  },
  {
    name: "La Pergoletti",
    description:
      "Nossa missão é estabelecer relações comerciais benéficas com diversos fornecedores que compartilham nosso compromisso com o atendimento ao cliente, qualidade e preços competitivos.",
    open: true,
    deliveryFeeCents: 670,
    ...RJ,
    street: "Rua General Polidoro",
    number: "180",
    neighborhood: "Botafogo",
    image: "restaurants/la-pergoletti.webp",
    category: "italiana",
    sections: [
      {
        title: "Fogazzas (Individuais)",
        products: [
          {
            name: "Fogazza Bacon",
            description: "Bacon, parmesão e mussarela.",
            priceCents: 1200,
            image: "products/fogazza.webp",
          },
          {
            name: "Fogazza A moda da Casa",
            description: "Calabresa, bacon, palmito e mussarela.",
            priceCents: 1200,
            image: "products/fogazza.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Gabriel",
        rating: 5,
        comment: "Fogazza deliciosa, massa leve.",
      },
      { customerName: "Camila", rating: 4, comment: "Recheio generoso." },
    ],
  },
  {
    name: "Sushi Eterno",
    description:
      "Existimos para garantir que cada hóspede receba um serviço rápido, profissional, amigável e cortês.",
    open: true,
    deliveryFeeCents: 750,
    ...SP,
    street: "Avenida Manoel Domingos Pinto",
    number: "507",
    neighborhood: "Parque Anhangüera",
    image: "restaurants/sushi-eterno.webp",
    category: "japonesa",
    sections: [
      {
        title: "Entrada",
        products: [
          {
            name: "Temaki",
            description: "Enrolado de arroz com alga marinha em forma de cone",
            priceCents: 1999,
            image: "products/temaki.webp",
          },
          {
            name: "Sashimi",
            description: "Peixe cru fatiado, salmao, atum e peixe prego",
            priceCents: 3090,
            image: "products/sashimi.webp",
          },
        ],
      },
    ],
    reviews: [
      { customerName: "Aline", rating: 5, comment: "Peixe fresquíssimo." },
      {
        customerName: "Pedro",
        rating: 5,
        comment: "Temaki enorme e caprichado.",
      },
      { customerName: "Renata", rating: 4, comment: "Sashimi muito bom." },
    ],
  },
  {
    name: "Okuyamah",
    description:
      "Restaurante conceituado, vencedor por 5 vezes como melhor restaurante Japones de São Paulo.",
    open: true,
    deliveryFeeCents: 830,
    ...RJ,
    street: "Rua Conde de Bonfim",
    number: "345",
    neighborhood: "Tijuca",
    image: "restaurants/okuyamah.webp",
    category: "japonesa",
    sections: [
      {
        title: "Entrada",
        products: [
          {
            name: "Hossomaki 16 unidades",
            description: "Enrolado fino com folha de alga marinha por fora.",
            priceCents: 2090,
            image: "products/hosomaki.webp",
          },
          {
            name: "Hot roll - 10 unidades",
            description: "10 unidades.",
            priceCents: 1200,
            image: "products/hot-holl.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Marcos",
        rating: 5,
        comment: "Hot roll crocante, nota dez.",
      },
      {
        customerName: "Larissa",
        rating: 4,
        comment: "Hossomaki bem enrolado.",
      },
      {
        customerName: "Diego",
        rating: 3,
        comment: "Bom, mas poderia vir mais molho.",
      },
    ],
  },
  {
    name: "Club Life",
    description:
      "NOSSA ESPECIALIDADE. pratos vegetais de alta qualidade,com opções de alimentos integrais, sem glúten e sem lactose.",
    open: true,
    deliveryFeeCents: 570,
    ...SP,
    street: "Alameda dos Uapês",
    number: "933",
    neighborhood: "Planalto Paulista",
    image: "restaurants/club-life.webp",
    category: "vegana",
    sections: [
      {
        title: "Saladas, molhos e wraps",
        products: [
          {
            name: "Coleslaw",
            description:
              "Repolho roxo, couve, cenoura, cebola, maionese de castanha e xylitol",
            priceCents: 899,
            image: "products/coleslaw.webp",
          },
          {
            name: "Side salad",
            description:
              "Mix de folhas com cenoura ralada, tomatinho sweet e semente de girassol.",
            priceCents: 990,
            image: "products/side-salad.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Vanessa",
        rating: 5,
        comment: "Saladas frescas e bem temperadas.",
      },
      {
        customerName: "Bruno",
        rating: 4,
        comment: "Ótimas opções sem glúten.",
      },
    ],
  },
  {
    name: "Casa Natural",
    description:
      "Oferecemos, desde 1981, refeições ovo-lacto-vegetarianas, leves, saudáveis, balanceadas e principalmente saborosas, procurando aliar o sabor, a qualidade de vida e o bem-estar dos clientes.",
    open: false,
    deliveryFeeCents: 830,
    ...SP,
    street: "Rua Natal",
    number: "938",
    neighborhood: "Cantinho do Céu",
    image: "restaurants/casa-natural.webp",
    category: "vegana",
    sections: [
      {
        title: "Saladas, molhos e wraps",
        products: [
          {
            name: "Salada de quinoa",
            description:
              "Alface americana, roxa, frisee, quinoa cozida, cenoura, tomate, damasco dessecado, amendoa crua.",
            priceCents: 2090,
            image: "products/salada-de-quinoa.webp",
          },
          {
            name: "Coleslaw",
            description:
              "Repolho roxo, couve, cenoura, cebola, maionese de castanha e xylitol",
            priceCents: 1100,
            image: "products/coleslaw2.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Sofia",
        rating: 5,
        comment: "Comida leve e saborosa, como sempre.",
      },
      { customerName: "André", rating: 4, comment: "A quinoa estava ótima." },
      {
        customerName: "Helena",
        rating: 4,
        comment: "Tradição de anos, recomendo.",
      },
    ],
  },
  {
    name: "Inti Peruano",
    description:
      "Cozinha peruana autêntica, com ceviches frescos e pratos tradicionais preparados com ingredientes selecionados e muito tempero andino.",
    open: true,
    deliveryFeeCents: 690,
    ...SP,
    street: "Rua Augusta",
    number: "1245",
    neighborhood: "Consolação",
    image: "restaurants/inti-peruano.webp",
    category: "peruana",
    sections: [
      {
        title: "Pratos Peruanos",
        products: [
          {
            name: "Ceviche Clássico",
            description:
              "Peixe branco marinado no limão com cebola roxa, coentro, pimenta e milho.",
            priceCents: 4290,
            image: "products/salada-de-quinoa.webp",
          },
          {
            name: "Lomo Saltado",
            description:
              "Tiras de carne salteadas com cebola, tomate, batata frita e arroz.",
            priceCents: 4890,
            image: "products/fritas.webp",
          },
        ],
      },
    ],
    reviews: [
      {
        customerName: "Isabela",
        rating: 5,
        comment: "Ceviche no ponto certo.",
      },
      {
        customerName: "Rodrigo",
        rating: 4,
        comment: "Lomo saltado muito saboroso.",
      },
    ],
  },
];
