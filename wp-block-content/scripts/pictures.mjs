/**
 * Prepares the pictures that WordPress cannot import by itself.
 *
 * Before publishing, WordPress copies pictures into the media library with one click, but only from public addresses that end in
 * .jpg, .png or the like. All others are saved to a folder here: from photo services, from the user's computer, from inside the
 * HTML. Their blocks become empty slots to upload into. The alt text goes into the file, because WordPress reads it there.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const IMPORTABLE = /^https?:\/\/(?!localhost\b|127\.|10\.|192\.168\.)[^?#]*\.(jpe?g|jpe|png|gif|webp|avif|heic|heif|bmp|tiff?|ico)([?#]|$)/i;
export const isImportable = ( address ) => IMPORTABLE.test( address );
export const isInLibrary = ( address ) => address.startsWith( '/wp-content/' );
const PLACEHOLDER_SERVICE = /^(https?:)?\/\/([\w-]+\.)*(placehold\.co|placehold\.it|placeholder\.com|dummyimage\.com|fakeimg\.pl)\//i;
export const isPlaceholder = ( address ) => PLACEHOLDER_SERVICE.test( address );

/** Where the blocks with an upload slot keep their picture. */
export const PICTURE = {
	'core/image': { url: 'url', alt: 'alt', id: 'id' },
	'core/cover': { url: 'url', alt: 'alt', id: 'id' },
	'core/media-text': { url: 'mediaUrl', alt: 'mediaAlt', id: 'mediaId' },
};

/** Tells whether a block holds a picture that still has to get into the media library, and WordPress cannot fetch it. */
export function needsUpload( { name, attributes } ) {
	const { url, id } = PICTURE[ name ] ?? {};
	const address = attributes[ url ];
	return Boolean( address && ! attributes[ id ] && attributes.backgroundType !== 'video' && ! isImportable( address ) && ! isInLibrary( address ) && ! isPlaceholder( address ) );
}

export const folderFor = ( file ) => `${ file.replace( /\.[^./\\]*$/, '' ) }-images`;

export async function read( address, folder ) {
	if ( address.startsWith( 'data:' ) ) {
		const comma = address.indexOf( ',' );
		const data = address.slice( comma + 1 );
		return address.slice( 0, comma ).endsWith( ';base64' ) ? Buffer.from( data, 'base64' ) : Buffer.from( decodeURIComponent( data ) );
	}
	if ( /^(https?:)?\/\//.test( address ) ) {
		const response = await fetch( address.replace( /^\/\//, 'https://' ).replace( /&amp;/g, '&' ), { signal: AbortSignal.timeout( 30000 ) } );
		if ( ! response.ok ) throw new Error( `The server answers ${ response.status }` );
		return Buffer.from( await response.arrayBuffer() );
	}
	return fs.readFileSync( address.startsWith( 'file:' ) ? fileURLToPath( address ) : path.resolve( folder, decodeURI( address ) ) );
}

const has = ( bytes, text, at = 0 ) => bytes.subarray( at, at + text.length ).toString( 'latin1' ) === text;
function getType( bytes ) {
	if ( has( bytes, '\xff\xd8\xff' ) ) return 'jpg';
	if ( has( bytes, '\x89PNG' ) ) return 'png';
	if ( has( bytes, 'GIF8' ) ) return 'gif';
	if ( has( bytes, 'RIFF' ) && has( bytes, 'WEBP', 8 ) ) return 'webp';
	if ( has( bytes, 'ftypavi', 4 ) ) return 'avif';
	throw new Error( 'WordPress accepts JPEG, PNG, WebP, AVIF and GIF only' );
}

const escape = ( text ) => text.replace( /[&<>"]/g, ( sign ) => `&#${ sign.charCodeAt( 0 ) };` );
const unescape = ( text ) => text.replace( /&#(\d+);/g, ( match, code ) => String.fromCharCode( code ) );

// XMP is the standard for texts inside picture files. WordPress takes the first packet in the file.
function toXmp( alt, source ) {
	// WordPress would store "&" as "&amp;" and drop everything from "<" on.
	const text = alt.replace( /&/g, '+' ).replace( /[<>]/g, '' ).replace( /\s+/g, ' ' ).trim();
	return Buffer.from(
		'<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">' +
			'<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:Iptc4xmpCore="http://iptc.org/std/Iptc4xmpCore/1.0/xmlns/">' +
			( text && `<Iptc4xmpCore:AltTextAccessibility><rdf:Alt><rdf:li xml:lang="x-default">${ escape( text ) }</rdf:li></rdf:Alt></Iptc4xmpCore:AltTextAccessibility>` ) +
			( /^(https?:)?\/\//.test( source ) ? `<dc:source>${ escape( source ) }</dc:source>` : '' ) +
			'</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>'
	);
}

// WordPress shows a description inside a JPEG as the caption, "OLYMPUS DIGITAL CAMERA" for example, even in place of the caption in
// the design. This blanks the three places it reads. Everything else stays, such as the name of the photographer.
function blankDescriptions( bytes ) {
	const result = Buffer.from( bytes );
	const blank = ( part, start, length ) => part.fill( ' ', start, start + length );
	const blankExif = ( exif ) => {
		const number = ( position, size ) => ( has( exif, 'II' ) ? exif.readUIntLE( position, size ) : exif.readUIntBE( position, size ) );
		const visit = ( directory ) => {
			for ( let left = number( directory, 2 ), entry = directory + 2; left > 0; left--, entry += 12 ) {
				const [ tag, length, value ] = [ number( entry, 2 ), number( entry + 4, 4 ), number( entry + 8, 4 ) ];
				if ( tag === 0x8769 ) visit( value ); // A second list, with the settings of the camera.
				if ( tag === 0x010e || tag === 0x9286 ) blank( exif, length > 4 ? value : entry + 8, length ); // Description and comment.
			}
		};
		visit( number( 4, 4 ) );
	};
	try {
		for ( let at = 2, size; result[ at ] === 0xff && result[ at + 1 ] !== 0xda; at += 2 + size ) {
			size = result.readUInt16BE( at + 2 );
			const part = result.subarray( at + 4, at + 2 + size );
			if ( has( part, 'Exif\0\0' ) ) blankExif( part.subarray( 6 ) );
			const isIptc = has( part, 'Photoshop 3.0' );
			for ( let start = 0; isIptc && ( start = part.indexOf( '\x1c\x02\x78', start, 'latin1' ) ) >= 0; start += 5 ) blank( part, start + 5, part.readUInt16BE( start + 3 ) );
		}
		return result;
	} catch {
		return bytes; // Broken data, which WordPress cannot read either.
	}
}

function crc32( bytes ) {
	let crc = -1;
	for ( const byte of bytes ) {
		crc ^= byte;
		for ( let bit = 0; bit < 8; bit++ ) crc = ( crc >>> 1 ) ^ ( crc & 1 ? 0xedb88320 : 0 );
	}
	return ( crc ^ -1 ) >>> 0;
}

/** Puts the packet where each format has a place for it, in front of one that may be there already. */
function insert( bytes, type, xmp ) {
	const number = ( value, size = 4 ) => Buffer.from( value.toString( 16 ).padStart( size * 2, '0' ), 'hex' );
	const at = ( position, ...parts ) => Buffer.concat( [ bytes.subarray( 0, position ), ...parts, bytes.subarray( position ) ] );
	if ( type === 'jpg' ) {
		const content = Buffer.concat( [ Buffer.from( 'http://ns.adobe.com/xap/1.0/\0' ), xmp ] );
		const hasHeader = has( bytes, '\xff\xe0', 2 ); // This one has to stay the first.
		return at( hasHeader ? 4 + bytes.readUInt16BE( 4 ) : 2, Buffer.from( [ 0xff, 0xe1 ] ), number( content.length + 2, 2 ), content );
	}
	if ( type === 'png' ) {
		const chunk = Buffer.concat( [ Buffer.from( 'iTXtXML:com.adobe.xmp\0\0\0\0\0' ), xmp ] );
		return at( 33, number( chunk.length - 4 ), chunk, number( crc32( chunk ) ) );
	}
	if ( type === 'webp' ) {
		const isExtended = has( bytes, 'VP8X', 12 );
		const result = at( isExtended ? 30 : bytes.length, Buffer.from( 'XMP ' ), number( xmp.length ).reverse(), xmp, Buffer.alloc( xmp.length % 2 ) );
		if ( isExtended ) result[ 20 ] |= 4; // "Has XMP".
		result.writeUInt32LE( result.length - 8, 4 );
		return result;
	}
	if ( type === 'gif' ) {
		// These 258 bytes lead a reader that does not know XMP out of the packet again.
		const end = Buffer.from( [ 1, ...Array.from( { length: 256 }, ( value, index ) => 255 - index ), 0 ] );
		const result = at( bytes.length - 1, Buffer.from( '!\xff\x0bXMP DataXMP', 'latin1' ), xmp, end );
		result.write( '89a', 3 ); // The first version, 87a, has no such extensions.
		return result;
	}
	return at( bytes.length, number( xmp.length + 24 ), Buffer.from( 'uuid' ), Buffer.from( 'be7acfcb97a942e89c71999491e3afac', 'hex' ), xmp ); // AVIF
}

const toName = ( text ) =>
	text.toLowerCase().replace( /ß/g, 'ss' ).normalize( 'NFKD' ).replace( /[\u0300-\u036f]/g, '' ).split( /[^a-z0-9]+/ ).filter( Boolean ).slice( 0, 6 ).join( '-' );

export const flatten = ( blocks ) => blocks.flatMap( ( block ) => [ block, ...flatten( block.innerBlocks ) ] );
export const map = ( blocks, change ) => blocks.map( ( block ) => ( { ...change( block ), innerBlocks: map( block.innerBlocks, change ) } ) );
export const slotOf = ( { attributes } ) => attributes.metadata?.name?.match( /^Upload: (.+)/ )?.[ 1 ];

/** Tells whether the colour or gradient of a cover is transparent itself, so that the picture shows although the strength is 100. */
export const isSeeThrough = ( { customOverlayColor = '', customGradient = '' } ) =>
	/#([\da-f]{4}|[\da-f]{8})\b|\btransparent\b/i.test( customOverlayColor + customGradient );

// When a picture is chosen for an empty cover, WordPress turns a strength of 100 into 50. 99 looks the same and stays.
const keepStrength = ( block ) =>
	block.name === 'core/cover' && slotOf( block ) && block.attributes.dimRatio === 100 && isSeeThrough( block.attributes )
		? { ...block, attributes: { ...block.attributes, dimRatio: 99 } }
		: block;

/**
 * Saves the pictures that WordPress cannot import and turns their blocks into upload slots.
 *
 * @param {Array}  blocks Blocks from rebuild().
 * @param {string} file   The markup file. Pictures go into the folder with its name plus "-images".
 * @return {Promise<{blocks: Array, failed: Array<{line: number, text: string}>}>} The blocks, and pictures that could not be read.
 */
export async function savePictures( blocks, file ) {
	const all = flatten( blocks );
	const folder = folderFor( file );
	const taken = new Set( all.map( slotOf ) );
	const saved = new Map(); // From address and alt text to file name, so a picture that appears twice is saved once.
	const slots = new Map();
	const failed = [];
	const contents = new Map();
	const wanted = all.filter( needsUpload );
	await Promise.all(
		[ ...new Set( wanted.map( ( { name, attributes } ) => attributes[ PICTURE[ name ].url ] ) ) ].map( async ( address ) => {
			const content = read( address, path.dirname( file ) ).then( ( bytes ) => ( { bytes, type: getType( bytes ) } ) );
			contents.set( address, await content.catch( ( problem ) => ( { problem } ) ) );
		} )
	);
	for ( const block of wanted ) {
		const { url, alt } = PICTURE[ block.name ];
		const address = block.attributes[ url ];
		const text = String( block.attributes[ alt ] ?? '' );
		const { bytes, type, problem } = contents.get( address );
		if ( problem ) {
			failed.push( { line: block.line, text: `${ block.name }: ${ address.slice( 0, 100 ) } cannot be read. ${ problem.cause?.message || problem.message }. Correct the address, or leave it out, name an empty slot, and tell the user.` } );
			continue;
		}
		const key = `${ address }\n${ text }`;
		if ( ! saved.has( key ) ) {
			const isOnline = /^(data:|(https?:)?\/\/)/.test( address );
			const last = address.startsWith( 'data:' ) ? '' : path.basename( decodeURI( address.split( /[?#]/ )[ 0 ] ) ).replace( /\.\w+$/, '' );
			const start = ( isOnline ? toName( text ) || toName( last ) : toName( last ) ) || 'picture';
			let name = `${ start }.${ type }`;
			for ( let count = 2; taken.has( name ); count++ ) name = `${ start }-${ count }.${ type }`;
			taken.add( name );
			saved.set( key, name );
			fs.mkdirSync( folder, { recursive: true } );
			fs.writeFileSync( path.join( folder, name ), insert( type === 'jpg' ? blankDescriptions( bytes ) : bytes, type, toXmp( text, address ) ) );
		}
		slots.set( block, saved.get( key ) );
	}
	const toSlot = ( block ) => {
		if ( ! slots.has( block ) ) return block;
		const { url, alt } = PICTURE[ block.name ];
		const metadata = { ...block.attributes.metadata, name: `Upload: ${ slots.get( block ) }` };
		return { ...block, attributes: { ...block.attributes, [ url ]: undefined, [ alt ]: undefined, metadata } };
	};
	return { blocks: map( blocks, ( block ) => keepStrength( toSlot( block ) ) ), failed };
}

/** Fills the slots again for the preview, with the addresses the pictures came from. */
export function showPictures( blocks, file ) {
	const sourceOf = ( slot ) => {
		const target = path.join( folderFor( file ), slot );
		return fs.existsSync( target ) && unescape( fs.readFileSync( target, 'latin1' ).match( /<dc:source>([^<]*)/ )?.[ 1 ] ?? '' );
	};
	return map( blocks, ( block ) => {
		const source = PICTURE[ block.name ] && slotOf( block ) && ! block.attributes[ PICTURE[ block.name ].url ] && sourceOf( slotOf( block ) );
		return source ? { ...block, attributes: { ...block.attributes, [ PICTURE[ block.name ].url ]: source } } : block;
	} );
}
