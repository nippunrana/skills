/** Finds what a block makes the browser load from another server on every visit, apart from a picture that gets imported. */
import { PICTURE } from './pictures.mjs';

const OTHER_SERVER = /^(https?:)?\/\//i;
const LOADING = { src: '[src]', poster: '[poster]', srcset: '[srcset]', data: 'object[data]', href: 'link[href]' };

const INSTEAD = [
	[ /^core\/embed$/, 'Use a picture with a link to it instead, or a quote with a link.' ],
	[ /^core\/(video|audio)$/, 'Leave the address out and name the block, such as "metadata":{"name":"Upload: tour.mp4"}, so that the user uploads the file.' ],
	[ /^core\/html$/, 'Use a native block, or leave it out.' ],
	[ /./, 'WordPress does not import this one. Use core/image or core/cover for a picture, or leave it out.' ],
];

/**
 * @param {Object} block  A block from rebuild().
 * @param {Object} editor { wp, window } from loadEditor().
 * @return {string[]} One sentence for each address.
 */
export function findExternal( { name, attributes, innerContent }, { wp, window } ) {
	const { style = {}, url } = attributes;
	const html = name === 'core/html' ? ( innerContent ?? [] ).filter( Boolean ).join( '' ) : wp.blocks.getSaveContent( name, attributes, [] );
	const root = new window.DOMParser().parseFromString( html, 'text/html' );
	const inTags = Object.entries( LOADING ).flatMap( ( [ attribute, selector ] ) => [ ...root.querySelectorAll( selector ) ].map( ( element ) => element.getAttribute( attribute ) ) );
	const css = [ ...root.querySelectorAll( 'style' ) ].map( ( element ) => element.textContent ).join( ' ' );
	const inCss = [ ...`${ css } ${ html } ${ style.css ?? '' }`.matchAll( /(?:url\(\s*|@import\s+)["']?([^"')\s]+)/gi ) ].map( ( match ) => match[ 1 ] );
	const imported = attributes.backgroundType !== 'video' && attributes[ PICTURE[ name ]?.url ];
	const all = [ ...inTags, ...inCss, style.background?.backgroundImage?.url, name === 'core/embed' && url ];
	const external = [ ...new Set( all ) ].filter( ( address ) => address && OTHER_SERVER.test( address ) && address !== imported );
	const [ , instead ] = INSTEAD.find( ( [ pattern ] ) => pattern.test( name ) );
	return external.map( ( address ) => `loads ${ address.slice( 0, 100 ) }. ${ instead }` );
}
