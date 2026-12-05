import type { Locale } from '#lib/types/year.js';

const NUMBER_WORDS: Record<Locale, string[]> = {
	'pt-BR': [
		'zero',
		'um',
		'dois',
		'três',
		'quatro',
		'cinco',
		'seis',
		'sete',
		'oito',
		'nove',
		'dez',
		'onze',
		'doze',
		'treze',
		'catorze',
		'quinze',
		'dezesseis',
		'dezessete',
		'dezoito',
		'dezenove',
		'vinte'
	],
	en: [
		'zero',
		'one',
		'two',
		'three',
		'four',
		'five',
		'six',
		'seven',
		'eight',
		'nine',
		'ten',
		'eleven',
		'twelve',
		'thirteen',
		'fourteen',
		'fifteen',
		'sixteen',
		'seventeen',
		'eighteen',
		'nineteen',
		'twenty'
	]
};

/** Small counts as words for editorial copy ("Ten years…"); larger ones stay numeric. */
function numberWord(n: number, locale: Locale): string {
	return NUMBER_WORDS[locale][n] ?? String(n);
}

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

const ptBR = {
	siteName: 'Year in Music',
	siteTagline: 'Um arquivo pessoal de álbuns do ano',
	heroTitle: 'Meus álbuns favoritos do ano',
	topN: (n: number) => `Top ${n}`,
	statsKicker: 'Estatísticas',
	albumsRated: 'álbuns avaliados',
	vsYear: (year: number) => `vs. ${year}`,
	amazing: 'Incríveis',
	greatOrBetter: 'Ótimos ou melhores',
	distributionTitle: 'Distribuição das notas',
	ratingColumn: 'Nota',
	countColumn: 'Álbuns',
	rankingKicker: 'O ranking',
	rankingTitle: (n: number) => `Os ${n} melhores álbuns`,
	bonusKicker: 'Bônus',
	bonusListLabel: 'Álbuns bônus',
	fullListOnRym: 'Lista completa no RateYourMusic',
	songsKicker: 'Playlist',
	bestSongs: (year: number) => `Melhores músicas de ${year}`,
	oneSongPerArtist: 'Uma música por artista.',
	openInSpotify: 'Abrir no Spotify',
	playlistEmbedTitle: (year: number) => `Playlist no Spotify: melhores músicas de ${year}`,
	archiveKicker: (first: number) => `Desde ${first}`,
	archiveTitle: 'O arquivo',
	archiveLink: 'Arquivo',
	statsLink: 'Estatísticas',
	/** Header label on phones, where the full word would crowd the bar. */
	statsLinkShort: 'Números',
	acrossTitle: 'Ao longo dos anos',
	/** Title-case variant for the document title and social previews. */
	acrossMetaTitle: 'Ao longo dos anos',
	acrossTagline: (years: number) =>
		years === 1
			? 'Um ano ouvindo, avaliando e escolhendo meus discos favoritos.'
			: `${capitalize(numberWord(years, 'pt-BR'))} anos ouvindo, avaliando e escolhendo meus discos favoritos.`,
	acrossDescription: (years: number) =>
		years === 1
			? 'Um ano de notas, rankings, artistas, gêneros e vencedores anuais no Year in Music.'
			: `${capitalize(numberWord(years, 'pt-BR'))} anos de notas, rankings, artistas, gêneros e vencedores anuais no Year in Music.`,
	bigPictureKicker: 'O panorama',
	yearsLabel: 'Anos',
	byYearKicker: 'Por ano',
	listenedTitle: 'Álbuns avaliados por ano',
	listenedLede: 'Álbuns avaliados a cada ano.',
	/** "2017, 2019 e 2021" */
	joinList: (items: string[]) =>
		items.length <= 1
			? (items[0] ?? '')
			: `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`,
	mostActiveKicker: 'Ano mais ativo',
	mostActiveCopy: (year: string, total: number) =>
		`${year} foi o ano com mais álbuns avaliados: ${total}.`,
	mostActiveTieCopy: (years: string, total: number) =>
		`${years} empataram como os anos com mais álbuns avaliados, ${total} cada.`,
	highLowKicker: 'O auge e o vale',
	strongestCopy: (year: string, pct: string) =>
		`${year} teve a maior proporção de álbuns com nota 4,0 ou superior: ${pct}.`,
	strongestTieCopy: (years: string, pct: string) =>
		`${years} dividiram a maior proporção de álbuns com nota 4,0 ou superior: ${pct}.`,
	toughestCopy: (year: string, pct: string) => `${year} teve a menor, ${pct}.`,
	toughestTieCopy: (years: string, pct: string) => `${years} dividiram a menor, ${pct}.`,
	recurringSoundKicker: 'O som recorrente',
	topGenreCopy: (genre: string, albums: number) =>
		`${genre} apareceu em ${albums} álbuns ranqueados, mais do que qualquer outro gênero principal.`,
	topGenreTieCopy: (genres: string, albums: number) =>
		`${genres} empataram como os gêneros principais mais frequentes, em ${albums} álbuns ranqueados cada.`,
	greatShareTitle: 'Ótimos ou melhores',
	greatShareLede: 'Parcela dos álbuns avaliados com nota 4,0 ou mais.',
	rarestKicker: 'A nota mais rara',
	amazingTitle: 'Incríveis',
	amazingLede: 'Álbuns com nota 5,0 em cada ano.',
	allYearsKicker: 'Todos os anos',
	profileTitle: 'Distribuição das notas',
	profileLede: (total: string) => `Todas as notas dadas a ${total} álbuns.`,
	artistsKicker: 'Artistas',
	recurringTitle: 'Presenças recorrentes',
	recurringLede: 'Quem mais voltou às listas anuais.',
	appearances: (n: number) => (n === 1 ? '1 presença' : `${n} presenças`),
	topFiveTimes: (n: number) => `${n}× Top 5`,
	genresKicker: 'Gêneros',
	soundTitle: 'O som dos anos',
	soundLede: (albums: number) => `Gêneros principais dos ${albums} álbuns ranqueados.`,
	albumsCount: (n: number) => (n === 1 ? '1 álbum' : `${n} álbuns`),
	collectionKicker: 'A coleção',
	rankedAlbumsLabel: 'Álbuns ranqueados',
	collectionCountedLabel: 'Na coleção',
	includeLateDiscoveries: 'Incluir descobertas tardias',
	collectionNote:
		'As estatísticas que podem contar as descobertas tardias têm uma chave própria, ligada por padrão. Contada, cada descoberta entra uma vez, no seu ano de lançamento: como um álbum com nota 5,0 e entre os artistas e os gêneros. As seções sem chave sempre refletem as listas originais.',
	lateRatedNote: (n: number) =>
		n === 1
			? 'Inclui 1 descoberta tardia: um álbum com nota 5,0, avaliado depois da publicação da lista daquele ano e contado no seu ano de lançamento.'
			: `Inclui ${n} descobertas tardias: álbuns com nota 5,0, avaliados depois da publicação da lista de cada ano e contados no seu ano de lançamento.`,
	originalListsTotal: (total: string) => `Listas originais: ${total} álbuns avaliados.`,
	lateRatedYearNote: (n: number) =>
		n === 1
			? 'Inclui 1 descoberta tardia: um álbum com nota 5,0, avaliado depois da publicação desta lista.'
			: `Inclui ${n} descobertas tardias: álbuns com nota 5,0, avaliados depois da publicação desta lista.`,
	originalListTotal: (total: number, comparison?: string) =>
		`Lista original: ${total} álbuns avaliados${comparison ? ` (${comparison})` : ''}.`,
	profileLedeCombined: (total: string, original: string, late: number) =>
		`Todas as notas dadas a ${total} álbuns: ${original} das listas originais e ${late === 1 ? '1 descoberta tardia, avaliada' : `${late} descobertas tardias, avaliadas`} depois com nota 5,0.`,
	ratingOutOfFive: (rating: string) => `Nota ${rating} de 5`,
	lateByReleaseYear: 'Por ano de lançamento',
	includingLate: (n: number) =>
		n === 1 ? 'inclui 1 descoberta tardia' : `inclui ${n} descobertas tardias`,
	soundLedeCombined: (total: number, ranked: number, late: number) =>
		`Gêneros principais de ${total} álbuns: ${ranked} ranqueados e ${late === 1 ? '1 descoberta tardia' : `${late} descobertas tardias`}.`,
	topGenreCombinedCopy: (genre: string, albums: number) =>
		`${genre} apareceu em ${albums} álbuns, contando as descobertas tardias, mais do que qualquer outro gênero principal.`,
	topGenreCombinedTieCopy: (genres: string, albums: number) =>
		`${genres} empataram como os gêneros principais mais frequentes, em ${albums} álbuns cada, contando as descobertas tardias.`,
	winnersKicker: 'O nº 1 de cada ano',
	winnersTitle: 'Os vencedores',
	openYear: (year: number) => `Abrir ${year}`,
	albumsRatedIn: (year: number, n: number) => `${year}: ${n} álbuns avaliados`,
	greatShareIn: (year: number, pct: string) => `${year}: ${pct} com nota 4,0 ou mais`,
	amazingIn: (year: number, n: number) =>
		`${year}: ${n === 1 ? '1 álbum' : `${n} álbuns`} com nota 5,0`,
	comingSoon: 'Em breve',
	currentYear: 'Ano atual',
	previousYear: 'Ano anterior',
	nextYear: 'Próximo ano',
	listenOnSpotify: 'Ouvir no Spotify',
	openInAppleMusic: 'Abrir no Apple Music',
	openOnBandcamp: 'Abrir no Bandcamp',
	viewOnRym: 'Ver no RateYourMusic',
	artworkAlt: (album: string, artist: string) => `Capa de ${album}, de ${artist}`,
	albumOnRym: (album: string) => `${album} no RateYourMusic`,
	opensInNewTab: 'abre em nova aba',
	languageLabel: 'Idioma',
	skipToContent: 'Ir para o conteúdo',
	notFoundTitle: 'Ano não encontrado',
	notFoundBody: 'Esse ano ainda não existe no arquivo.',
	backToNewest: 'Voltar ao ano mais recente',
	footerNote: 'Notas no RateYourMusic, playlists no Spotify.',
	pageDescription: (year: number, topN: number) =>
		`Meus ${topN} álbuns favoritos de ${year}, estatísticas e a playlist com as melhores músicas do ano.`,
	specialEditionKicker: 'Edição especial',
	specialEditionsTitle: 'Edições especiais',
	exploreCollection: 'Explorar a coleção',
	latestYear: 'Ano mais recente',
	playlistEmbedTitleNamed: (name: string) => `Playlist no Spotify: ${name}`,
	specialCoverAlt: (range: string, title: string) => `Capa da edição especial ${range}: ${title}`,
	lateLink: 'Descobertas tardias',
	lateKicker: 'Depois da lista',
	lateTitle: 'Descobertas tardias',
	/** Title-case variant for the document title and social previews. */
	lateMetaTitle: 'Descobertas Tardias',
	lateYearIntro:
		'Álbuns incríveis deste ano que só descobri depois de publicar minha lista original. O ano acabou, mas as descobertas continuaram.',
	lateListLabel: 'Descobertas tardias',
	allLateDiscoveries: 'Todas as descobertas tardias',
	discoveredIn: (year: number) => `Descoberto em ${year}`,
	lateTagline: 'As listas estão congeladas no tempo. As descobertas nunca param.',
	/** The second sentence of the tagline, alone, for the share cards. */
	lateCardLine: 'As descobertas nunca param',
	lateExplainer:
		'Cada ranking anual continua exatamente como foi publicado. Estes são álbuns que só descobri depois, todos com nota 5,0: Incríveis. Cada um fica no ano em que foi lançado, com nota mas sem posição no ranking, e nunca altera a lista original.',
	lateDescription:
		'Álbuns incríveis que só descobri depois de publicar a lista de cada ano. As listas estão congeladas no tempo. As descobertas nunca param.',
	lateCount: (n: number) => (n === 1 ? '1 descoberta tardia' : `${n} descobertas tardias`),
	lateCollectionKicker: 'As descobertas',
	filterReleaseYear: 'Ano de lançamento',
	filterDiscoveredYear: 'Ano da descoberta',
	filterAll: 'Todos',
	lateEmpty: 'Nenhuma descoberta tardia por enquanto.',
	lateNoMatch: 'Nenhuma descoberta tardia com esses filtros.',
	clearFilters: 'Limpar filtros'
};

type Dictionary = typeof ptBR;

const en: Dictionary = {
	siteName: 'Year in Music',
	siteTagline: 'A personal archive of albums of the year',
	heroTitle: 'My favorite albums of the year',
	topN: (n) => `Top ${n}`,
	statsKicker: 'Statistics',
	albumsRated: 'albums rated',
	vsYear: (year) => `vs. ${year}`,
	amazing: 'Amazing',
	greatOrBetter: 'Great or better',
	distributionTitle: 'Rating distribution',
	ratingColumn: 'Rating',
	countColumn: 'Albums',
	rankingKicker: 'The ranking',
	rankingTitle: (n) => `The ${n} best albums`,
	bonusKicker: 'Bonus',
	bonusListLabel: 'Bonus albums',
	fullListOnRym: 'Full list on RateYourMusic',
	songsKicker: 'Playlist',
	bestSongs: (year) => `Best songs of ${year}`,
	oneSongPerArtist: 'One song per artist.',
	openInSpotify: 'Open in Spotify',
	playlistEmbedTitle: (year) => `Spotify playlist: best songs of ${year}`,
	archiveKicker: (first) => `Since ${first}`,
	archiveTitle: 'The archive',
	archiveLink: 'Archive',
	statsLink: 'Stats',
	statsLinkShort: 'Stats',
	acrossTitle: 'Across the years',
	acrossMetaTitle: 'Across the Years',
	acrossTagline: (years) =>
		years === 1
			? 'One year of listening, rating and choosing my favorite records.'
			: `${capitalize(numberWord(years, 'en'))} years of listening, rating and choosing my favorite records.`,
	acrossDescription: (years) =>
		years === 1
			? 'One year of ratings, rankings, artists, genres and annual winners across Year in Music.'
			: `${capitalize(numberWord(years, 'en'))} years of ratings, rankings, artists, genres and annual winners across Year in Music.`,
	bigPictureKicker: 'The big picture',
	yearsLabel: 'Years',
	byYearKicker: 'By year',
	listenedTitle: 'Albums rated by year',
	listenedLede: 'Albums rated each year.',
	joinList: (items) =>
		items.length <= 1
			? (items[0] ?? '')
			: `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`,
	mostActiveKicker: 'Most active year',
	mostActiveCopy: (year, total) => `${year} led with ${total} albums rated, the most of any year.`,
	mostActiveTieCopy: (years, total) => `${years} tied for the most albums rated, at ${total} each.`,
	highLowKicker: 'The high and the low',
	strongestCopy: (year, pct) => `${year} had the highest Great-or-better rate at ${pct}.`,
	strongestTieCopy: (years, pct) => `${years} shared the highest Great-or-better rate at ${pct}.`,
	toughestCopy: (year, pct) => `${year} had the lowest, at ${pct}.`,
	toughestTieCopy: (years, pct) => `${years} shared the lowest, at ${pct}.`,
	recurringSoundKicker: 'The recurring sound',
	topGenreCopy: (genre, albums) =>
		`${genre} appeared on ${albums} ranked albums, more than any other primary genre.`,
	topGenreTieCopy: (genres, albums) =>
		`${genres} tied as the most frequent primary genres, on ${albums} ranked albums each.`,
	greatShareTitle: 'Great or better',
	greatShareLede: 'Share of the albums rated that scored 4.0 or higher.',
	rarestKicker: 'The rarest rating',
	amazingTitle: 'Amazing',
	amazingLede: 'Albums rated 5.0 in each year.',
	allYearsKicker: 'All years',
	profileTitle: 'Rating distribution',
	profileLede: (total) => `Every rating given to ${total} albums.`,
	artistsKicker: 'Artists',
	recurringTitle: 'Repeat appearances',
	recurringLede: 'Who kept coming back to the yearly lists.',
	appearances: (n) => (n === 1 ? '1 appearance' : `${n} appearances`),
	topFiveTimes: (n) => `${n}× Top 5`,
	genresKicker: 'Genres',
	soundTitle: 'The sound of the years',
	soundLede: (albums) => `Primary genres across the ${albums} ranked albums.`,
	albumsCount: (n) => (n === 1 ? '1 album' : `${n} albums`),
	collectionKicker: 'The collection',
	rankedAlbumsLabel: 'Ranked albums',
	collectionCountedLabel: 'In the collection',
	includeLateDiscoveries: 'Include late discoveries',
	collectionNote:
		'Statistics that can count late discoveries have their own switch, on by default. Counted, each discovery appears once, under its release year: as an album rated 5.0 and among the artists and genres. Sections without a switch always reflect the original lists.',
	lateRatedNote: (n) =>
		n === 1
			? "Includes 1 late discovery: an album rated 5.0 after its year's list was published, counted under its release year."
			: `Includes ${n} late discoveries: albums rated 5.0 after their year's list was published, counted under their release year.`,
	originalListsTotal: (total) => `Original lists: ${total} albums rated.`,
	lateRatedYearNote: (n) =>
		n === 1
			? 'Includes 1 late discovery: an album rated 5.0 after this list was published.'
			: `Includes ${n} late discoveries: albums rated 5.0 after this list was published.`,
	originalListTotal: (total, comparison) =>
		`Original list: ${total} albums rated${comparison ? ` (${comparison})` : ''}.`,
	profileLedeCombined: (total, original, late) =>
		`Every rating given to ${total} albums: ${original} from the original lists and ${late === 1 ? '1 late discovery' : `${late} late discoveries`} rated 5.0 afterwards.`,
	ratingOutOfFive: (rating) => `Rated ${rating} out of 5`,
	lateByReleaseYear: 'By release year',
	includingLate: (n) => (n === 1 ? 'incl. 1 late discovery' : `incl. ${n} late discoveries`),
	soundLedeCombined: (total, ranked, late) =>
		`Primary genres across ${total} albums: ${ranked} ranked and ${late === 1 ? '1 late discovery' : `${late} late discoveries`}.`,
	topGenreCombinedCopy: (genre, albums) =>
		`${genre} appeared on ${albums} albums, late discoveries included, more than any other primary genre.`,
	topGenreCombinedTieCopy: (genres, albums) =>
		`${genres} tied as the most frequent primary genres, on ${albums} albums each, late discoveries included.`,
	winnersKicker: "Every year's #1",
	winnersTitle: 'The winners',
	openYear: (year) => `Open ${year}`,
	albumsRatedIn: (year, n) => `${year}: ${n} albums rated`,
	greatShareIn: (year, pct) => `${year}: ${pct} rated 4.0 or higher`,
	amazingIn: (year, n) => `${year}: ${n === 1 ? '1 album' : `${n} albums`} rated 5.0`,
	comingSoon: 'Coming soon',
	currentYear: 'Current year',
	previousYear: 'Previous year',
	nextYear: 'Next year',
	listenOnSpotify: 'Listen on Spotify',
	openInAppleMusic: 'Open in Apple Music',
	openOnBandcamp: 'Open on Bandcamp',
	viewOnRym: 'View on RateYourMusic',
	artworkAlt: (album, artist) => `Cover of ${album} by ${artist}`,
	albumOnRym: (album) => `${album} on RateYourMusic`,
	opensInNewTab: 'opens in a new tab',
	languageLabel: 'Language',
	skipToContent: 'Skip to content',
	notFoundTitle: 'Year not found',
	notFoundBody: 'That year is not in the archive yet.',
	backToNewest: 'Back to the newest year',
	footerNote: 'Ratings on RateYourMusic, playlists on Spotify.',
	pageDescription: (year, topN) =>
		`My ${topN} favorite albums of ${year}, statistics and the year's best songs playlist.`,
	specialEditionKicker: 'Special edition',
	specialEditionsTitle: 'Special editions',
	exploreCollection: 'Explore the collection',
	latestYear: 'Latest year',
	playlistEmbedTitleNamed: (name) => `Spotify playlist: ${name}`,
	specialCoverAlt: (range, title) => `Cover of the ${range} special edition: ${title}`,
	lateLink: 'Late discoveries',
	lateKicker: 'After the list',
	lateTitle: 'Late discoveries',
	lateMetaTitle: 'Late Discoveries',
	lateYearIntro:
		"Amazing albums from this year that I only discovered after publishing my original list. The year ended, but the discoveries didn't.",
	lateListLabel: 'Late discoveries',
	allLateDiscoveries: 'All late discoveries',
	discoveredIn: (year) => `Discovered in ${year}`,
	lateTagline: 'The lists are frozen in time. The discoveries never stop.',
	lateCardLine: 'The discoveries never stop',
	lateExplainer:
		'Each yearly ranking stays exactly as it was published. These are albums I only discovered afterwards, all rated 5.0: Amazing. Each is filed under the year it was released, rated but never ranked, and never changes the original list.',
	lateDescription:
		"Amazing albums I only discovered after publishing each year's list. The lists are frozen in time. The discoveries never stop.",
	lateCount: (n) => (n === 1 ? '1 late discovery' : `${n} late discoveries`),
	lateCollectionKicker: 'The discoveries',
	filterReleaseYear: 'Release year',
	filterDiscoveredYear: 'Year discovered',
	filterAll: 'All',
	lateEmpty: 'No late discoveries yet.',
	lateNoMatch: 'No late discoveries match these filters.',
	clearFilters: 'Clear filters'
};

export const translations: Record<Locale, Dictionary> = { 'pt-BR': ptBR, en };
export type { Dictionary };
