/** Colour conversion and contrast. */

const pair = ( number ) => Math.round( Math.min( 255, Math.max( 0, number ) ) ).toString( 16 ).padStart( 2, '0' );

function hslToRgb( hue, saturation, lightness ) {
	const channel = ( offset ) => {
		const k = ( offset + hue / 30 ) % 12;
		return 255 * ( lightness - saturation * Math.min( lightness, 1 - lightness ) * Math.max( -1, Math.min( k - 3, 9 - k, 1 ) ) );
	};
	return [ channel( 0 ), channel( 8 ), channel( 4 ) ];
}

/**
 * Rewrites rgb(), rgba(), hsl() and hsla() as hex. WordPress strips the bracket forms from inline styles
 * when someone without the unfiltered_html right saves the post, which can also make the block invalid.
 *
 * @param {string} css A CSS value or declaration list.
 * @return {string} The same text with hex colours.
 */
export function toHex( css ) {
	return css.replace( /\b(rgb|hsl)a?\(([^()]*)\)/gi, ( original, kind, list ) => {
		const [ a = '', b = '', c = '', alpha = '1' ] = list.split( /[\s,/]+/ ).filter( Boolean );
		const ratio = ( text, full ) => ( text.endsWith( '%' ) ? ( parseFloat( text ) / 100 ) * full : parseFloat( text ) );
		const channels =
			kind.toLowerCase() === 'hsl'
				? hslToRgb( ( ( parseFloat( a ) % 360 ) + 360 ) % 360, parseFloat( b ) / 100, parseFloat( c ) / 100 )
				: [ a, b, c ].map( ( text ) => ratio( text, 255 ) );
		const opacity = ratio( alpha, 1 );
		if ( [ ...channels, opacity ].some( Number.isNaN ) ) return original;
		return `#${ channels.map( pair ).join( '' ) }${ opacity < 1 ? pair( opacity * 255 ) : '' }`;
	} );
}

const inFull = ( colour ) => colour.toLowerCase().replace( /^#(.)(.)(.)$/, '#$1$1$2$2$3$3' );

/** Tells whether two colours are the same, such as #FFF and #ffffff. */
export const isSameColour = ( one = '', two = '' ) => inFull( one ) === inFull( two );

/**
 * @param {string} hex Colour as #rgb or #rrggbb.
 * @return {number} Relative luminance as defined by WCAG, 0 (black) to 1 (white).
 */
export function luminance( hex ) {
	const [ red, green, blue ] = [ 1, 3, 5 ].map( ( start ) => {
		const value = parseInt( inFull( hex ).slice( start, start + 2 ), 16 ) / 255;
		return value <= 0.04045 ? value / 12.92 : ( ( value + 0.055 ) / 1.055 ) ** 2.4;
	} );
	return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * @param {string} one Colour as hex.
 * @param {string} two Colour as hex.
 * @return {number} WCAG contrast ratio, 1 to 21.
 */
export function contrast( one, two ) {
	const [ dark, light ] = [ luminance( one ), luminance( two ) ].sort( ( a, b ) => a - b );
	return ( light + 0.05 ) / ( dark + 0.05 );
}
