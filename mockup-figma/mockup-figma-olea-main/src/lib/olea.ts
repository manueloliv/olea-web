import type { Recipe, Pantry, User } from '@/payload-types'

export type RecipeId = Recipe['id']
export type PantryId = Pantry['id']
export type Lang = 'es' | 'pt'
export type Term = Pick<Pantry, 'id' | 'name' | 'namePt' | 'kind' | 'symbol' | 'enabled'>
export type Dish = Omit<Recipe, 'owner' | 'photos' | 'updatedAt' | 'createdAt'> & {
  editable: boolean
  photos: { id: RecipeId; url: string; alt: string }[]
}
export type Session = { name: string; admin: boolean; id: User['id'] }
export type Workspace = { session: Session | null; archived: Dish[]; owned: Dish[]; terms: Term[] }
export type Draft = {
  title: string; titlePt: string; description: string; descriptionPt: string; category: string;
  time: number; servings: number; difficulty: Recipe['difficulty']; video: string;
  ingredients: { name: string; namePt: string; item: string; amount: string; measure: string; allergens: string[] }[]
  steps: { text: string; textPt: string; minutes: number; seconds: number }[]
}

export const idOf = <T extends string | number>(value: T | { id: T } | null | undefined) => value == null ? '' : String(typeof value === 'object' ? value.id : value)
export const localized = (es: string, pt: string | null | undefined, lang: Lang) => lang === 'pt' && pt ? pt : es
export const normalize = (value: string) => value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
export const kinds = ['category', 'ingredient', 'measure', 'allergen'] as const
export const copy = {
  es: {
    brand: 'recetas que sazonan recuerdos', home: 'Inicio', search: 'Buscar', favorites: 'Favoritos', profile: 'Perfil', archive: 'Recetas deshabilitadas', admin: 'Administración', new: 'Nueva receta', menu: 'Explorar', collection: 'Tu recetario',
    welcome: 'DE NUESTRA COCINA A LA TUYA', headline: 'Cocina con cariño.', intro: 'Encuentra inspiración para lo cotidiano y vuelve a los sabores que te hacen sentir en casa.',
    placeholder: 'Busca recetas o ingredientes', featured: 'RECETA DESTACADA', see: 'Ver receta', recipes: 'Explora las recetas', recipe: 'receta', count: 'recetas', all: 'Todas', reset: 'Limpiar filtros',
    empty: 'No encontramos recetas', emptyBody: 'Prueba con otros filtros o vuelve al recetario.', noArchive: 'No hay recetas deshabilitadas.', noFavorites: 'Todavía no guardaste favoritas.',
    ingredients: 'Ingredientes', steps: 'Preparación', servings: 'Porciones', time: 'Tiempo', category: 'Categoría', name: 'Nombre', ingredient: 'Ingrediente', maxTime: 'Tiempo máximo (min)',
    easy: 'Fácil', medium: 'Intermedia', advanced: 'Avanzada', back: 'Volver', close: 'Cerrar', edit: 'Editar receta', disable: 'Deshabilitar', restore: 'Restaurar', share: 'Compartir', pdf: 'Exportar PDF', cook: 'Iniciar modo cocina', timer: 'Temporizador',
    metric: 'Medidas originales', convert: 'Ver equivalencias', step: 'Paso', next: 'Siguiente', previous: 'Anterior', finish: 'Terminar', start: 'Iniciar', pause: 'Pausar', restart: 'Reiniciar', video: 'Ver video',
    theme: 'Modo oscuro', language: 'Idioma', account: 'Cuenta', signup: 'Crear cuenta', login: 'Iniciar sesión', logout: 'Cerrar sesión', email: 'Correo electrónico', password: 'Contraseña', accountBody: 'Inicia sesión para crear recetas y recuperar las que hayas deshabilitado.',
    save: 'Guardar', cancel: 'Cancelar', ok: 'Entendido', error: 'No se pudo completar la acción. Inténtalo de nuevo.', signInNeeded: 'Inicia sesión para continuar.', saved: 'Receta guardada', copied: 'Enlace copiado', copyLink: 'Copia este enlace para compartir la receta.', disableBody: 'Se ocultará del recetario. Puedes recuperarla desde Recetas deshabilitadas.', restoreBody: 'La receta volverá a aparecer en el recetario.',
    disabled: 'Deshabilitada', enabled: 'Habilitada', active: 'Activas', enable: 'Habilitar', add: 'Añadir', photos: 'Fotos', details: 'Datos de la receta', description: 'Descripción', difficulty: 'Dificultad', quantity: 'Cantidad', measure: 'Medida', allergen: 'Alérgenos', none: 'Sin seleccionar', minutes: 'Minutos', seconds: 'Segundos', linkVideo: 'Enlace de video (opcional)', remove: 'Quitar', required: 'Completa el nombre, la descripción, la categoría, al menos un ingrediente y un paso.', maxPhotos: 'Puedes agregar hasta 5 fotos (máx. 5 MB por foto).', archiveBody: 'Recupera tus recetas sin perder ingredientes, fotos ni pasos.', restricted: 'Esta área está disponible solo para administradores.', offline: 'Sin conexión · puedes consultar el recetario descargado.', categories: 'Categorías', measures: 'Medidas', done: '¡Listo!', printHint: 'En el diálogo de impresión, elige «Guardar como PDF».',
  },
  pt: {
    brand: 'receitas que temperam memórias', home: 'Início', search: 'Buscar', favorites: 'Favoritas', profile: 'Perfil', archive: 'Receitas desativadas', admin: 'Administração', new: 'Nova receita', menu: 'Explorar', collection: 'Seu livro de receitas',
    welcome: 'DA NOSSA COZINHA PARA A SUA', headline: 'Cozinhe com carinho.', intro: 'Encontre inspiração para o dia a dia e reviva os sabores que fazem você se sentir em casa.',
    placeholder: 'Busque receitas ou ingredientes', featured: 'RECEITA EM DESTAQUE', see: 'Ver receita', recipes: 'Explore as receitas', recipe: 'receita', count: 'receitas', all: 'Todas', reset: 'Limpar filtros',
    empty: 'Não encontramos receitas', emptyBody: 'Experimente outros filtros ou volte ao livro de receitas.', noArchive: 'Não há receitas desativadas.', noFavorites: 'Você ainda não tem favoritas.',
    ingredients: 'Ingredientes', steps: 'Preparo', servings: 'Porções', time: 'Tempo', category: 'Categoria', name: 'Nome', ingredient: 'Ingrediente', maxTime: 'Tempo máximo (min)',
    easy: 'Fácil', medium: 'Intermediária', advanced: 'Avançada', back: 'Voltar', close: 'Fechar', edit: 'Editar receita', disable: 'Desativar', restore: 'Restaurar', share: 'Compartilhar', pdf: 'Exportar PDF', cook: 'Iniciar modo de preparo', timer: 'Temporizador',
    metric: 'Medidas originais', convert: 'Ver equivalências', step: 'Etapa', next: 'Próxima', previous: 'Anterior', finish: 'Concluir', start: 'Iniciar', pause: 'Pausar', restart: 'Reiniciar', video: 'Ver vídeo',
    theme: 'Modo escuro', language: 'Idioma', account: 'Conta', signup: 'Criar conta', login: 'Entrar', logout: 'Sair', email: 'E-mail', password: 'Senha', accountBody: 'Entre para criar receitas e recuperar as que você desativou.',
    save: 'Salvar', cancel: 'Cancelar', ok: 'Entendi', error: 'Não foi possível concluir a ação. Tente novamente.', signInNeeded: 'Entre para continuar.', saved: 'Receita salva', copied: 'Link copiado', copyLink: 'Copie este link para compartilhar a receita.', disableBody: 'A receita ficará oculta. Você pode recuperá-la em Receitas desativadas.', restoreBody: 'A receita voltará a aparecer no livro de receitas.',
    disabled: 'Desativada', enabled: 'Ativada', active: 'Ativas', enable: 'Ativar', add: 'Adicionar', photos: 'Fotos', details: 'Dados da receita', description: 'Descrição', difficulty: 'Dificuldade', quantity: 'Quantidade', measure: 'Medida', allergen: 'Alérgenos', none: 'Sem seleção', minutes: 'Minutos', seconds: 'Segundos', linkVideo: 'Link do vídeo (opcional)', remove: 'Remover', required: 'Preencha nome, descrição, categoria, pelo menos um ingrediente e uma etapa.', maxPhotos: 'Adicione até 5 fotos (máx. 5 MB por foto).', archiveBody: 'Recupere suas receitas sem perder ingredientes, fotos ou etapas.', restricted: 'Área disponível apenas para administradores.', offline: 'Sem conexão · consulte o livro de receitas baixado.', categories: 'Categorias', measures: 'Medidas', done: 'Pronto!', printHint: 'Na janela de impressão, escolha «Salvar como PDF».',
  },
}
export type Text = typeof copy.es
