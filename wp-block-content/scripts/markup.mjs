/**
 * Reads block markup as text: finds block comments with their position and JSON, and compares two versions
 * of a block to find content or settings that would be lost.
 */

// The same pattern WordPress's own parser uses to find block comments.
const BLOCK_COMMENT =
	/<!--\s+(\/)?wp:([a-z][a-z0-9_-]*\/)?([a-z][a-z0-9_-]*)\s+({(?:(?=([^}]+|}+(?=})|(?!}\s+\/?-->)[^])*)\5|[^]*?)}\s+)?(\/)?-->/g;

const lineAt = ( source, index ) => source.slice( 0, index ).split( '\n' ).length;

/**
 * Lists the opening block comments in document order and checks that every block is closed.
 *
 * @param {string} source Block markup.
 * @return {{blocks: Array<{name: string, line: number, start: number, end: number, settings: Object}>, problems: Array<{line: number, text: string}>}} Result.
 */
export function readComments( source ) {
	const blocks = [];
	const problems = [];
	const open = [];
	const recognised = new Set();
	for ( const match of source.matchAll( BLOCK_COMMENT ) ) {
		const [ , closing, namespace, slug, json, , selfClosing ] = match;
		const name = ( namespace ?? 'core/' ) + slug;
		const line = lineAt( source, match.index );
		const end = match.index + match[ 0 ].length;
		recognised.add( match.index );
		if ( closing ) {
			const last = open.pop();
			if ( ! last ) {
				problems.push( { line, text: `Closing comment for ${ name } has no opening comment.` } );
			} else if ( last.name !== name ) {
				problems.push( { line, text: `${ name } is closed here, but ${ last.name } from line ${ last.line } is still open.` } );
				break;
			} else {
				last.end = end;
			}
			continue;
		}
		let settings = {};
		try {
			settings = json ? JSON.parse( json ) : {};
		} catch ( error ) {
			problems.push( { line, text: `The settings of ${ name } are not valid JSON (${ error.message }). WordPress would ignore all of them.` } );
		}
		const block = { name, line, start: match.index, end, settings };
		blocks.push( block );
		if ( ! selfClosing ) open.push( block );
	}
	if ( ! problems.length ) {
		for ( const { name, line } of open ) {
			problems.push( { line, text: `${ name } is never closed, so WordPress would swallow everything after it.` } );
		}
	}
	for ( const match of source.matchAll( /<!--\s*\/?\s*wp:[^]*?-->/gi ) ) {
		if ( ! recognised.has( match.index ) ) {
			problems.push( { line: lineAt( source, match.index ), text: `WordPress does not recognise this comment: ${ match[ 0 ].slice( 0, 80 ) }` } );
		}
	}
	return { blocks, problems };
}

// WordPress adds these by itself when the page is shown, and the block format has no place for them.
const AUTOMATIC = /^(loading|decoding|fetchpriority|srcset|sizes|data-object-fit)$/;

function inventory( html, window ) {
	const text = html.replace( BLOCK_COMMENT, ' ' ).replace( /<wbr\b[^>]*>/gi, '' ); // <wbr> is no content and would split a word.
	const root = new window.DOMParser().parseFromString( text, 'text/html' ).body;
	const items = [];
	const walk = ( node ) => {
		if ( node.nodeType === 3 ) {
			items.push( ...node.data.split( /\s+/ ).filter( Boolean ).map( ( word ) => [ 'text', word ] ) );
			return;
		}
		if ( node.nodeType === 8 ) {
			items.push( [ 'comment', node.data.trim() ] );
			return;
		}
		for ( const { name, value } of node.attributes ?? [] ) {
			const isMedia = /^(img|video|iframe)$/i.test( node.nodeName );
			if ( AUTOMATIC.test( name ) || ( isMedia && /^(width|height)$/.test( name ) ) ) continue;
			if ( name === 'class' ) {
				items.push( ...value.split( /\s+/ ).filter( Boolean ).map( ( token ) => [ 'class', token ] ) );
			} else if ( name === 'style' ) {
				const properties = value.split( /;(?![^(]*\))/ ).map( ( rule ) => rule.split( ':' )[ 0 ].trim() );
				items.push( ...properties.filter( Boolean ).map( ( property ) => [ 'style', property ] ) );
			} else {
				items.push( [ name, value ] );
			}
		}
		node.childNodes.forEach( walk );
	};
	walk( root );
	return items;
}

/**
 * Finds what the first piece of HTML has and the second does not: words, links, images, ids, classes, styles.
 *
 * @param {string} before HTML as written.
 * @param {string} after  HTML as WordPress would save it.
 * @param {Object} window DOM window.
 * @return {Array<{kind: string, value: string}>} Missing items; neighbouring words are joined.
 */
export function findLost( before, after, window ) {
	const left = new Map();
	for ( const item of inventory( after, window ) ) {
		const key = item.join( '\0' );
		left.set( key, ( left.get( key ) ?? 0 ) + 1 );
	}
	const lost = [];
	let previousWasLostText = false;
	for ( const [ kind, value ] of inventory( before, window ) ) {
		const key = `${ kind }\0${ value }`;
		const count = left.get( key ) ?? 0;
		if ( count ) left.set( key, count - 1 );
		else if ( kind === 'text' && previousWasLostText ) lost.at( -1 ).value += ` ${ value }`;
		else lost.push( { kind, value } );
		if ( kind === 'text' ) previousWasLostText = ! count;
	}
	return lost;
}

// Classes that WordPress writes from a setting, and the settings that can be behind each of them.
const CLASS_FROM_SETTING = [
	[ /^align(left|right|center|wide|full)$/, 'align' ],
	[ /^has-text-align-/, 'textAlign', 'style.typography.textAlign' ],
	[ /^has-.+-font-size$/, 'fontSize', 'style.typography.fontSize' ],
	[ /^has-.+-font-family$/, 'fontFamily', 'style.typography.fontFamily' ],
	[ /^has-(.+-)?border-color$/, 'borderColor', 'style.border.color' ],
	[ /^has-(.+-)?background(-color)?$/, 'backgroundColor', 'gradient', 'style.color.background', 'style.color.gradient', 'overlayColor', 'customOverlayColor' ],
	[ /^(has-background-dim(-\d+)?|wp-block-cover__gradient-background)$/, 'dimRatio' ],
	[ /^is-light$/, 'isDark' ],
	[ /^is-open$/, 'openByDefault' ],
	[ /^wp-image-\d+$/, 'id', 'mediaId' ],
	[ /^size-/, 'sizeSlug', 'mediaSizeSlug' ],
	[ /^has-link-color$/, 'style.elements.link' ],
	[ /^has-(?!icon-).+-color$/, 'textColor', 'style.color.text' ],
	[ /^has-drop-cap$/, 'dropCap' ],
	[ /^has-media-on-the-right$/, 'mediaPosition' ],
	[ /^has-.+-icon-size$/, 'size' ],
	[ /^(is-position-|has-custom-content-position$)/, 'contentPosition' ],
	[ /^(is|are)-vertically-aligned-/, 'verticalAlignment' ],
	[ /^is-(not-)?stacked-on-mobile$/, 'isStackedOnMobile' ],
	[ /^is-cropped$/, 'imageCrop' ],
	[ /^columns-(\d|default)$/, 'columns' ],
];

/**
 * Tells whether a block has the setting that a class comes from, such as "align" for alignwide.
 *
 * @param {string} token    The class.
 * @param {Object} settings Settings of the block.
 * @return {boolean|undefined} undefined for a class that no setting writes.
 */
export function hasSettingFor( token, settings ) {
	if ( token.startsWith( 'is-style-' ) ) return /is-style-/.test( settings.className ) || undefined;
	const [ , ...paths ] = CLASS_FROM_SETTING.find( ( [ pattern ] ) => pattern.test( token ) ) ?? [];
	const isSet = ( path ) => path.split( '.' ).reduce( ( part, key ) => part?.[ key ], settings ) !== undefined;
	return paths.length ? paths.some( isSet ) : undefined;
}

const leaves = ( value, path = [] ) =>
	value && typeof value === 'object' && ! Array.isArray( value )
		? Object.entries( value ).flatMap( ( [ key, child ] ) => leaves( child, [ ...path, key ] ) )
		: [ [ path.join( '.' ), value ] ];

/**
 * Finds settings that WordPress would drop because the block does not know them in this version.
 *
 * @param {Object} settings   Settings as written in the block comment.
 * @param {string} after      The block as WordPress would save it.
 * @param {Object} attributes The block type's attribute definitions.
 * @return {string[]} Names of the ignored settings, such as "layout.colour".
 */
export function findIgnoredSettings( settings, after, attributes ) {
	const written = new Map( leaves( settings ) );
	const kept = new Map( leaves( readComments( after ).blocks[ 0 ].settings ) );
	const renamed = [ ...kept ].filter( ( [ setting ] ) => ! written.has( setting ) ).map( ( [ , value ] ) => String( value ) );
	const isKept = ( [ setting, value ] ) => {
		const attribute = attributes[ setting.split( '.' )[ 0 ] ];
		// Read from the HTML rather than the comment, or left out because it is the default anyway.
		if ( kept.has( setting ) || attribute?.source || String( attribute?.default ) === String( value ) ) return true;
		// Converted by WordPress: the value is still there under the new name.
		return renamed.some( ( other ) => other.includes( String( value ) ) );
	};
	return [ ...written ].filter( ( item ) => ! isKept( item ) ).map( ( [ setting ] ) => setting );
}
