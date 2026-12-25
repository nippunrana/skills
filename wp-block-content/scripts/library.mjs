/**
 * Finds pictures that the user has already uploaded.
 *
 * WordPress knows a picture in its library by an ID. If the block lacks it, WordPress takes even its own picture for one from another
 * server: it offers to import it a second time, and phones load the full size. Every visitor may read the list of the library, so a
 * link or a file name is enough to find the ID.
 */
import path from 'node:path';
import { flatten, folderFor, isPlaceholder, map, PICTURE, read, slotOf } from './pictures.mjs';

const ask = ( address, method ) => fetch( address, { method, signal: AbortSignal.timeout( 30000 ) } );
const isOnline = ( address ) => /^(https?:)?\/\//.test( address );
const decode = ( text ) => {
	try {
		return decodeURIComponent( text );
	} catch {
		return text; // A file name with a real "%".
	}
};
const fileOf = ( address ) => ( address.startsWith( 'data:' ) ? '' : path.basename( decode( address.split( /[?#]/ )[ 0 ] ) ) );

// WordPress cleans file names: "Käse & Brot (2).JPG" becomes "Kase-Brot-2.jpg", or "Kaese-Brot-2.jpg" on a German site.
const wordsOf = ( file ) => file.replace( /\.\w+$/, '' ).normalize( 'NFKD' ).replace( /\p{M}/gu, '' ).toLowerCase().split( /[^\p{L}\p{N}]+/u ).filter( Boolean );
const plain = ( file ) => wordsOf( file ).join( '' ).replace( /([aou])e/g, '$1' ).replace( /ß|ss/g, 's' );
const withoutSize = ( file ) => file.replace( /-\d+x\d+(\.\w+)$/, '$1' ); // "hero-1024x683.jpg" is a smaller version of "hero.jpg".

/** The file as it was uploaded. WordPress shows a smaller copy of large photos and keeps the original beside it. */
const originalOf = ( { filename, source_url: address } ) => new URL( encodeURIComponent( filename ?? '' ), address ).href;

async function search( site, words ) {
	const query = new URLSearchParams( {
		rest_route: '/wp/v2/media',
		media_type: 'image',
		per_page: 100,
		_fields: 'id,date,source_url,filename,alt_text,media_details',
		search: words.slice( 0, 8 ).join( ' ' ), // WordPress looks for more than nine words as one long text.
	} );
	const response = await ask( `${ site }/?${ query }` );
	const items = response.ok && ( await response.json().catch( () => undefined ) );
	if ( ! Array.isArray( items ) ) throw new Error( `The server answers ${ response.status }, without the list` );
	return items;
}

/** The size in bytes, or undefined for a file that cannot be read. */
async function sizeOf( address, folder ) {
	try {
		if ( ! isOnline( address ) ) return ( await read( address, folder ) ).length;
		const response = await ask( address.replace( /^\/\//, 'https://' ), 'HEAD' );
		return ( response.ok && Number( response.headers.get( 'content-length' ) ) ) || undefined;
	} catch {
		return undefined;
	}
}

async function find( source, site, folder ) {
	const file = fileOf( source );
	const items = await search( site, wordsOf( withoutSize( file ) ) );
	const placeOf = ( address ) => address.replace( /^(https?:)?\/\/(www\.)?/, '' ).split( /[?#]/ )[ 0 ];
	const place = placeOf( decode( source.startsWith( '/' ) && ! isOnline( source ) ? new URL( source, site ).href : source ) );
	const linksOf = ( item ) => [ item.source_url, originalOf( item ), ...Object.values( item.media_details?.sizes ?? {} ).map( ( size ) => size.source_url ) ];
	const linked = items.find( ( item ) => linksOf( item ).some( ( link ) => placeOf( decode( link ) ) === place ) );
	if ( linked ) return { item: linked, isSure: true };

	// The best name first: the same, the same with another ending, with a number that WordPress adds to a name in use, and
	// without the size. Among equals the newest file comes first.
	const namesLike = ( { filename = '' } ) => [
		plain( filename ) === plain( file ) && path.extname( filename ).toLowerCase() === path.extname( file ).toLowerCase(),
		plain( filename ) === plain( file ),
		plain( filename.replace( /-\d+(\.\w+)$/, '$1' ) ) === plain( file ),
		plain( filename ) === plain( withoutSize( file ) ),
	].indexOf( true );
	const named = items.filter( ( item ) => namesLike( item ) >= 0 ).sort( ( a, b ) => namesLike( a ) - namesLike( b ) );
	const size = named.length && ( await sizeOf( source, folder ) );
	for ( const item of size ? named : [] ) {
		if ( ( await sizeOf( originalOf( item ) ) ) === size ) return { item, isSure: true };
	}
	return { item: named[ 0 ], isSure: false };
}

/**
 * Fills in link and ID of the pictures that are in the media library.
 *
 * @param {Array}  blocks  Blocks from rebuild().
 * @param {string} address The address of the user's site.
 * @param {string} file    The markup file. Paths of pictures start in its folder.
 * @return {Promise<Object>} The blocks, and lists of { line, text }: found, unsure, missing.
 */
export async function fillFromLibrary( blocks, address, file ) {
	const site = address.replace( /^(?!https?:\/\/)/, 'https://' ).replace( /\/(wp-(admin|content|login)\b.*)?$/, '' );
	const result = { blocks, found: [], unsure: [], missing: [] };
	const answers = new Map();
	const filled = new Map();
	for ( const block of flatten( blocks ) ) {
		const { url, alt, id } = PICTURE[ block.name ] ?? {};
		const { [ url ]: written, [ id ]: known, backgroundType, metadata } = block.attributes;
		const slot = ! written && slotOf( block );
		const source = slot ? path.join( path.basename( folderFor( file ) ), slot ) : written;
		if ( ! url || known || ! source || backgroundType === 'video' || isPlaceholder( source ) || ! wordsOf( fileOf( source ) ).length ) continue;
		if ( ! answers.has( source ) ) answers.set( source, await find( source, site, path.dirname( file ) ) );
		const { item, isSure } = answers.get( source );
		if ( ! item ) {
			result.missing.push( { line: block.line, text: fileOf( source ) } );
			continue;
		}
		const { width, height } = item.media_details ?? {};
		if ( isSure ) result.found.push( { line: block.line, text: `${ fileOf( item.source_url ) }, ID ${ item.id }` } );
		else result.unsure.push( { line: block.line, text: `${ item.source_url } (ID ${ item.id }, ${ width } × ${ height }, uploaded ${ item.date.slice( 0, 10 ) }) for ${ slot || written }` } );
		const { name, ...rest } = metadata ?? {};
		filled.set( block, {
			[ url ]: item.source_url,
			[ id ]: item.id,
			...( slot && { [ alt ]: item.alt_text || undefined, metadata: Object.keys( rest ).length ? rest : undefined } ),
		} );
	}
	result.blocks = map( blocks, ( block ) => ( { ...block, attributes: { ...block.attributes, ...filled.get( block ) } } ) );
	return result;
}
