import { Category } from '../types/ecart';

export interface CatalogItem {
  name: string;
  categoryId: string;
  categoryHint?: 'pet';
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function resolveCatalogCategoryId(
  item: CatalogItem,
  categories: Category[]
): string {
  if (item.categoryHint === 'pet') {
    const petCat = categories.find((c) => /pet/i.test(c.name));
    if (petCat) return petCat.id;
  }
  if (categories.some((c) => c.id === item.categoryId)) {
    return item.categoryId;
  }
  const fallback = categories.find((c) => c.id === 'cat-outros');
  return fallback?.id ?? categories[0]?.id ?? 'cat-outros';
}

export const BRAZILIAN_GROCERY_CATALOG: CatalogItem[] = [
  // Frutas (Hortifrúti)
  { name: 'Banana prata', categoryId: 'cat-hortifruti' },
  { name: 'Banana nanica', categoryId: 'cat-hortifruti' },
  { name: 'Banana da terra', categoryId: 'cat-hortifruti' },
  { name: 'Maçã fuji', categoryId: 'cat-hortifruti' },
  { name: 'Maçã gala', categoryId: 'cat-hortifruti' },
  { name: 'Laranja pera', categoryId: 'cat-hortifruti' },
  { name: 'Laranja lima', categoryId: 'cat-hortifruti' },
  { name: 'Limão taiti', categoryId: 'cat-hortifruti' },
  { name: 'Limão siciliano', categoryId: 'cat-hortifruti' },
  { name: 'Mamão papaia', categoryId: 'cat-hortifruti' },
  { name: 'Mamão formosa', categoryId: 'cat-hortifruti' },
  { name: 'Melancia', categoryId: 'cat-hortifruti' },
  { name: 'Melão', categoryId: 'cat-hortifruti' },
  { name: 'Manga palmer', categoryId: 'cat-hortifruti' },
  { name: 'Manga tommy', categoryId: 'cat-hortifruti' },
  { name: 'Abacaxi', categoryId: 'cat-hortifruti' },
  { name: 'Uva roxa sem semente', categoryId: 'cat-hortifruti' },
  { name: 'Uva verde sem semente', categoryId: 'cat-hortifruti' },
  { name: 'Morango', categoryId: 'cat-hortifruti' },
  { name: 'Abacate', categoryId: 'cat-hortifruti' },
  { name: 'Goiaba', categoryId: 'cat-hortifruti' },
  { name: 'Maracujá', categoryId: 'cat-hortifruti' },
  { name: 'Pera', categoryId: 'cat-hortifruti' },
  { name: 'Ameixa', categoryId: 'cat-hortifruti' },
  { name: 'Pêssego', categoryId: 'cat-hortifruti' },
  { name: 'Kiwi', categoryId: 'cat-hortifruti' },
  { name: 'Caqui', categoryId: 'cat-hortifruti' },
  { name: 'Coco verde', categoryId: 'cat-hortifruti' },
  { name: 'Tangerina (mexerica)', categoryId: 'cat-hortifruti' },
  { name: 'Acerola', categoryId: 'cat-hortifruti' },

  // Legumes, Verduras e Temperos (Hortifrúti)
  { name: 'Tomate italiano', categoryId: 'cat-hortifruti' },
  { name: 'Tomate cereja', categoryId: 'cat-hortifruti' },
  { name: 'Cebola', categoryId: 'cat-hortifruti' },
  { name: 'Cebola roxa', categoryId: 'cat-hortifruti' },
  { name: 'Alho', categoryId: 'cat-hortifruti' },
  { name: 'Batata inglesa', categoryId: 'cat-hortifruti' },
  { name: 'Batata doce', categoryId: 'cat-hortifruti' },
  { name: 'Mandioquinha (batata baroa)', categoryId: 'cat-hortifruti' },
  { name: 'Cenoura', categoryId: 'cat-hortifruti' },
  { name: 'Beterraba', categoryId: 'cat-hortifruti' },
  { name: 'Abobrinha italiana', categoryId: 'cat-hortifruti' },
  { name: 'Berinjela', categoryId: 'cat-hortifruti' },
  { name: 'Chuchu', categoryId: 'cat-hortifruti' },
  { name: 'Pepino', categoryId: 'cat-hortifruti' },
  { name: 'Pimentão verde', categoryId: 'cat-hortifruti' },
  { name: 'Pimentão vermelho', categoryId: 'cat-hortifruti' },
  { name: 'Pimentão amarelo', categoryId: 'cat-hortifruti' },
  { name: 'Brócolis', categoryId: 'cat-hortifruti' },
  { name: 'Couve-flor', categoryId: 'cat-hortifruti' },
  { name: 'Repolho verde', categoryId: 'cat-hortifruti' },
  { name: 'Repolho roxo', categoryId: 'cat-hortifruti' },
  { name: 'Alface crespa', categoryId: 'cat-hortifruti' },
  { name: 'Alface americana', categoryId: 'cat-hortifruti' },
  { name: 'Rúcula', categoryId: 'cat-hortifruti' },
  { name: 'Agrião', categoryId: 'cat-hortifruti' },
  { name: 'Couve manteiga', categoryId: 'cat-hortifruti' },
  { name: 'Espinafre', categoryId: 'cat-hortifruti' },
  { name: 'Cheiro-verde', categoryId: 'cat-hortifruti' },
  { name: 'Coentro', categoryId: 'cat-hortifruti' },
  { name: 'Cebolinha', categoryId: 'cat-hortifruti' },
  { name: 'Salsinha', categoryId: 'cat-hortifruti' },
  { name: 'Hortelã', categoryId: 'cat-hortifruti' },
  { name: 'Gengibre', categoryId: 'cat-hortifruti' },
  { name: 'Mandioca (aipim)', categoryId: 'cat-hortifruti' },
  { name: 'Abóbora cabotiá', categoryId: 'cat-hortifruti' },
  { name: 'Quiabo', categoryId: 'cat-hortifruti' },
  { name: 'Vagem', categoryId: 'cat-hortifruti' },
  { name: 'Milho verde', categoryId: 'cat-hortifruti' },
  { name: 'Chicória (escarola)', categoryId: 'cat-hortifruti' },

  // Alimentos & Despensa
  { name: 'Arroz branco', categoryId: 'cat-alimentos' },
  { name: 'Arroz integral', categoryId: 'cat-alimentos' },
  { name: 'Arroz parboilizado', categoryId: 'cat-alimentos' },
  { name: 'Feijão carioca', categoryId: 'cat-alimentos' },
  { name: 'Feijão preto', categoryId: 'cat-alimentos' },
  { name: 'Feijão fradinho', categoryId: 'cat-alimentos' },
  { name: 'Macarrão espaguete', categoryId: 'cat-alimentos' },
  { name: 'Macarrão parafuso', categoryId: 'cat-alimentos' },
  { name: 'Macarrão penne', categoryId: 'cat-alimentos' },
  { name: 'Óleo de soja', categoryId: 'cat-alimentos' },
  { name: 'Azeite de oliva extra virgem', categoryId: 'cat-alimentos' },
  { name: 'Sal refinado', categoryId: 'cat-alimentos' },
  { name: 'Sal grosso', categoryId: 'cat-alimentos' },
  { name: 'Açúcar refinado', categoryId: 'cat-alimentos' },
  { name: 'Açúcar cristal', categoryId: 'cat-alimentos' },
  { name: 'Açúcar mascavo', categoryId: 'cat-alimentos' },
  { name: 'Café torrado e moído', categoryId: 'cat-alimentos' },
  { name: 'Café solúvel', categoryId: 'cat-alimentos' },
  { name: 'Farinha de trigo', categoryId: 'cat-alimentos' },
  { name: 'Farinha de mandioca', categoryId: 'cat-alimentos' },
  { name: 'Fubá (farinha de milho)', categoryId: 'cat-alimentos' },
  { name: 'Goma de tapioca', categoryId: 'cat-alimentos' },
  { name: 'Aveia em flocos', categoryId: 'cat-alimentos' },
  { name: 'Granola', categoryId: 'cat-alimentos' },
  { name: 'Molho de tomate', categoryId: 'cat-alimentos' },
  { name: 'Extrato de tomate', categoryId: 'cat-alimentos' },
  { name: 'Maionese', categoryId: 'cat-alimentos' },
  { name: 'Ketchup', categoryId: 'cat-alimentos' },
  { name: 'Mostarda', categoryId: 'cat-alimentos' },
  { name: 'Vinagre de álcool', categoryId: 'cat-alimentos' },
  { name: 'Vinagre de maçã', categoryId: 'cat-alimentos' },
  { name: 'Milho em lata', categoryId: 'cat-alimentos' },
  { name: 'Ervilha em lata', categoryId: 'cat-alimentos' },
  { name: 'Atum em lata', categoryId: 'cat-alimentos' },
  { name: 'Sardinha em lata', categoryId: 'cat-alimentos' },
  { name: 'Leite condensado', categoryId: 'cat-alimentos' },
  { name: 'Creme de leite', categoryId: 'cat-alimentos' },
  { name: 'Achocolatado em pó', categoryId: 'cat-alimentos' },
  { name: 'Chocolate em pó', categoryId: 'cat-alimentos' },
  { name: 'Fermento químico', categoryId: 'cat-alimentos' },
  { name: 'Fermento biológico', categoryId: 'cat-alimentos' },
  { name: 'Biscoito cream cracker', categoryId: 'cat-alimentos' },
  { name: 'Biscoito maisena', categoryId: 'cat-alimentos' },
  { name: 'Biscoito recheado', categoryId: 'cat-alimentos' },
  { name: 'Bolacha água e sal', categoryId: 'cat-alimentos' },
  { name: 'Pipoca de micro-ondas', categoryId: 'cat-alimentos' },
  { name: 'Amendoim', categoryId: 'cat-alimentos' },
  { name: 'Mel', categoryId: 'cat-alimentos' },
  { name: 'Geleia', categoryId: 'cat-alimentos' },
  { name: 'Pimenta-do-reino', categoryId: 'cat-alimentos' },
  { name: 'Orégano', categoryId: 'cat-alimentos' },
  { name: 'Colorau', categoryId: 'cat-alimentos' },
  { name: 'Cominho', categoryId: 'cat-alimentos' },
  { name: 'Molho shoyu', categoryId: 'cat-alimentos' },
  { name: 'Ovos brancos', categoryId: 'cat-alimentos' },
  { name: 'Ovos vermelhos', categoryId: 'cat-alimentos' },
  { name: 'Carne moída', categoryId: 'cat-alimentos' },
  { name: 'Peito de frango', categoryId: 'cat-alimentos' },
  { name: 'Coxa e sobrecoxa', categoryId: 'cat-alimentos' },
  { name: 'Filé de tilápia', categoryId: 'cat-alimentos' },
  { name: 'Patinho bovino', categoryId: 'cat-alimentos' },
  { name: 'Alcatra', categoryId: 'cat-alimentos' },
  { name: 'Linguiça calabresa', categoryId: 'cat-alimentos' },
  { name: 'Linguiça toscana', categoryId: 'cat-alimentos' },
  { name: 'Bacon', categoryId: 'cat-alimentos' },
  { name: 'Carne seca (charque)', categoryId: 'cat-alimentos' },
  { name: 'Salsicha', categoryId: 'cat-alimentos' },

  // Padaria & Frios / Laticínios
  { name: 'Pão francês', categoryId: 'cat-padaria' },
  { name: 'Pão de forma', categoryId: 'cat-padaria' },
  { name: 'Pão integral', categoryId: 'cat-padaria' },
  { name: 'Pão de queijo', categoryId: 'cat-padaria' },
  { name: 'Bisnaguinha', categoryId: 'cat-padaria' },
  { name: 'Torrada', categoryId: 'cat-padaria' },
  { name: 'Bolo simples', categoryId: 'cat-padaria' },
  { name: 'Presunto', categoryId: 'cat-padaria' },
  { name: 'Mussarela', categoryId: 'cat-padaria' },
  { name: 'Queijo prato', categoryId: 'cat-padaria' },
  { name: 'Queijo minas frescal', categoryId: 'cat-padaria' },
  { name: 'Queijo parmesão ralado', categoryId: 'cat-padaria' },
  { name: 'Requeijão cremoso', categoryId: 'cat-padaria' },
  { name: 'Manteiga', categoryId: 'cat-padaria' },
  { name: 'Margarina', categoryId: 'cat-padaria' },
  { name: 'Cream cheese', categoryId: 'cat-padaria' },
  { name: 'Mortadela', categoryId: 'cat-padaria' },
  { name: 'Peito de peru', categoryId: 'cat-padaria' },
  { name: 'Leite integral', categoryId: 'cat-padaria' },
  { name: 'Leite desnatado', categoryId: 'cat-padaria' },
  { name: 'Leite sem lactose', categoryId: 'cat-padaria' },
  { name: 'Iogurte natural', categoryId: 'cat-padaria' },
  { name: 'Iogurte grego', categoryId: 'cat-padaria' },
  { name: 'Leite fermentado', categoryId: 'cat-padaria' },

  // Bebidas
  { name: 'Água mineral sem gás', categoryId: 'cat-bebidas' },
  { name: 'Água mineral com gás', categoryId: 'cat-bebidas' },
  { name: 'Suco de laranja', categoryId: 'cat-bebidas' },
  { name: 'Suco de uva integral', categoryId: 'cat-bebidas' },
  { name: 'Refrigerante cola', categoryId: 'cat-bebidas' },
  { name: 'Refrigerante guaraná', categoryId: 'cat-bebidas' },
  { name: 'Água de coco', categoryId: 'cat-bebidas' },
  { name: 'Cerveja', categoryId: 'cat-bebidas' },
  { name: 'Vinho tinto', categoryId: 'cat-bebidas' },
  { name: 'Chá mate', categoryId: 'cat-bebidas' },
  { name: 'Chá de camomila', categoryId: 'cat-bebidas' },
  { name: 'Energético', categoryId: 'cat-bebidas' },
  { name: 'Bebida de aveia', categoryId: 'cat-bebidas' },
  { name: 'Leite de amêndoas', categoryId: 'cat-bebidas' },

  // Congelados
  { name: 'Batata frita congelada', categoryId: 'cat-congelados' },
  { name: 'Hambúrguer congelado', categoryId: 'cat-congelados' },
  { name: 'Nuggets de frango', categoryId: 'cat-congelados' },
  { name: 'Lasanha congelada', categoryId: 'cat-congelados' },
  { name: 'Pizza congelada', categoryId: 'cat-congelados' },
  { name: 'Pão de queijo congelado', categoryId: 'cat-congelados' },
  { name: 'Polpa de fruta congelada', categoryId: 'cat-congelados' },
  { name: 'Sorvete', categoryId: 'cat-congelados' },
  { name: 'Açaí congelado', categoryId: 'cat-congelados' },
  { name: 'Legumes congelados', categoryId: 'cat-congelados' },

  // Higiene
  { name: 'Papel higiênico', categoryId: 'cat-higiene' },
  { name: 'Sabonete em barra', categoryId: 'cat-higiene' },
  { name: 'Sabonete líquido', categoryId: 'cat-higiene' },
  { name: 'Shampoo', categoryId: 'cat-higiene' },
  { name: 'Condicionador', categoryId: 'cat-higiene' },
  { name: 'Creme dental', categoryId: 'cat-higiene' },
  { name: 'Escova de dentes', categoryId: 'cat-higiene' },
  { name: 'Fio dental', categoryId: 'cat-higiene' },
  { name: 'Enxaguante bucal', categoryId: 'cat-higiene' },
  { name: 'Desodorante', categoryId: 'cat-higiene' },
  { name: 'Absorvente', categoryId: 'cat-higiene' },
  { name: 'Cotonete', categoryId: 'cat-higiene' },
  { name: 'Algodão', categoryId: 'cat-higiene' },
  { name: 'Álcool em gel', categoryId: 'cat-higiene' },
  { name: 'Protetor solar', categoryId: 'cat-higiene' },
  { name: 'Hidratante corporal', categoryId: 'cat-higiene' },
  { name: 'Lâmina de barbear', categoryId: 'cat-higiene' },
  { name: 'Lenço umedecido', categoryId: 'cat-higiene' },
  { name: 'Fralda descartável', categoryId: 'cat-higiene' },

  // Limpeza
  { name: 'Detergente líquido', categoryId: 'cat-limpeza' },
  { name: 'Sabão em pó', categoryId: 'cat-limpeza' },
  { name: 'Sabão líquido para roupas', categoryId: 'cat-limpeza' },
  { name: 'Amaciante', categoryId: 'cat-limpeza' },
  { name: 'Água sanitária', categoryId: 'cat-limpeza' },
  { name: 'Desinfetante', categoryId: 'cat-limpeza' },
  { name: 'Limpador multiuso', categoryId: 'cat-limpeza' },
  { name: 'Álcool líquido', categoryId: 'cat-limpeza' },
  { name: 'Esponja de louça', categoryId: 'cat-limpeza' },
  { name: 'Esponja de aço', categoryId: 'cat-limpeza' },
  { name: 'Papel toalha', categoryId: 'cat-limpeza' },
  { name: 'Guardanapo', categoryId: 'cat-limpeza' },
  { name: 'Saco de lixo', categoryId: 'cat-limpeza' },
  { name: 'Limpa-vidros', categoryId: 'cat-limpeza' },
  { name: 'Desengordurante', categoryId: 'cat-limpeza' },
  { name: 'Inseticida', categoryId: 'cat-limpeza' },

  // Outros & Pet
  { name: 'Filtro de café', categoryId: 'cat-outros' },
  { name: 'Papel alumínio', categoryId: 'cat-outros' },
  { name: 'Papel filme', categoryId: 'cat-outros' },
  { name: 'Papel manteiga', categoryId: 'cat-outros' },
  { name: 'Fósforo', categoryId: 'cat-outros' },
  { name: 'Pilha AA', categoryId: 'cat-outros' },
  { name: 'Pilha AAA', categoryId: 'cat-outros' },
  { name: 'Ração para gato', categoryId: 'cat-outros', categoryHint: 'pet' },
  { name: 'Ração para cachorro', categoryId: 'cat-outros', categoryHint: 'pet' },
  { name: 'Areia sanitária para gato', categoryId: 'cat-outros', categoryHint: 'pet' },
  { name: 'Sachê para gato', categoryId: 'cat-outros', categoryHint: 'pet' },
  { name: 'Petisco para cachorro', categoryId: 'cat-outros', categoryHint: 'pet' },
];

export function searchBrazilianCatalog(
  query: string,
  maxResults = 8
): CatalogItem[] {
  const norm = normalizeSearchText(query);
  if (norm.length < 2) return [];

  const startsWith: CatalogItem[] = [];
  const includes: CatalogItem[] = [];

  for (const item of BRAZILIAN_GROCERY_CATALOG) {
    const itemNorm = normalizeSearchText(item.name);
    if (itemNorm.startsWith(norm)) {
      startsWith.push(item);
    } else if (itemNorm.includes(norm)) {
      includes.push(item);
    }
    if (startsWith.length + includes.length >= maxResults * 2) break;
  }

  return [...startsWith, ...includes].slice(0, maxResults);
}
