/**
 * The CSS that keeps the theme out of a page with a look of its own.
 *
 * Themes style p, h2, li, blockquote, td, img and button directly, and that beats what a group passes on to the blocks
 * inside. White text turns grey, headings turn uppercase, bullets disappear. This CSS hands these elements back to the group.
 * It never repeats a value of the design: everything is "inherit" or neutral, and an element with a setting of its own is left
 * alone. So what the user changes in the editor later still shows on the page. The font family is not touched.
 *
 * Two things make the order of strength right: settings, then CSS written by hand, then the guard, then the theme.
 * - The !important beats the theme, however long its selectors are.
 * - Everything stands in :where(), so CSS on a block inside, which WordPress prints later, beats the guard.
 */
const HEADING = 'h1,h2,h3,h4,h5,h6';
const TEXT = 'p,ul,ol,li,dl,dt,dd,table,td,th,blockquote,figure,pre';
const WORDS = 'strong,b,em,i,small,abbr';
const ON_PICTURE = '.wp-block-gallery .wp-block-image figcaption'; // In a gallery the caption lies on the picture.
const CAPTION = `cite,figcaption:not(${ ON_PICTURE })`;
const BUTTON = '.wp-block-button__link';
const TOGGLE = '.wp-block-accordion-heading__toggle,.wp-block-tab-list button';
const QUESTION = '.wp-block-accordion-heading,summary';
const TAB = '.wp-block-tab-panel'; // The only block that is a <section>.
const PULLQUOTE = '.wp-block-pullquote';
const FILLING = '.wp-block-cover__image-background,.wp-block-cover__video-background,.is-image-fill-element>.wp-block-media-text__media img';
const DOTS = 'hr.is-style-dots';
const ALL = `${ HEADING },${ TEXT },${ CAPTION },${ BUTTON },${ TOGGLE },summary`;
const tint = ( percent ) => `color-mix(in srgb,currentcolor ${ percent }%,#0000)`;

/** One rule for the elements inside, except those with a setting of their own. */
const rule = ( elements, exceptions, css, pseudo = '' ) =>
	`& :where(:is(${ elements })${ exceptions && `:not(${ exceptions })` })${ pseudo }{${ css.split( ';' ).map( ( part ) => `${ part } !important` ).join( ';' ) }}`;

// One rule for each side: a heading with a line below it must not keep the line that the theme draws on its left.
const SIDES = [ 'top', 'right', 'bottom', 'left' ];
const border = ( elements ) => SIDES.map( ( side ) => rule( elements, `[style*=border-width],[style*=border-${ side }-width]`, `border-${ side }:0` ) );
const spacing = ( property, elements, values ) => SIDES.map( ( side, i ) =>
	rule( elements, `[style*="${ property }:"],[style*=${ property }-${ side }]`, `${ property }-${ side }:${ values[ i ] }` ) );

// Children of the blocks that place their content, whether that is the section itself or a block inside it.
const CHILD = '[class*=is-layout-]>*,.wp-block-media-text__content>*';
const NEXT_CHILD = '.is-layout-flow>*+*,.is-layout-constrained>*+*,.wp-block-media-text__content>*+*';
const BOX = [ 'group', 'column', 'cover', 'media-text', 'quote', 'details', 'accordion', 'accordion-panel', 'tabs', 'tab-panel' ].map( ( name ) => `.wp-block-${ name }` ).join( ',' );
// On the page of a classic theme. In block themes and in the editor, "Block spacing" has to keep working.
const onClassicPage = ( css ) => css.replace( '&', '&:where(:not(.wp-block-post-content *,.editor-styles-wrapper *))' );

// Classic themes put the content of groups into one more element, and give it and everything in it a width and margins.
const INNER = '.wp-block-group__inner-container,.wp-block-cover__inner-container';
const PLACED = ':is(.wp-block-group,.wp-block-column,.wp-block-media-text__content,.wp-block-group__inner-container,.wp-block-cover__inner-container)>*';
const ALIGNED = '.alignwide,.alignfull,.alignleft,.alignright,.aligncenter';

/** What a block tells the blocks inside: the distance between them, their greatest width, the colour of headings and links. */
export const GAP = '--wpbc-gap';
export const WIDTH = '--wpbc-width';
export const HEADING_COLOUR = '--wpbc-heading';
export const LINK_COLOUR = '--wp--style--color--link'; // Twenty Twenty-One reads it, too. WordPress no longer sets it.

// Themes that colour cells, code or quotes also give them a background. A quote with a text colour of its own must not keep it, so
// each of the two has its own exception. For headings and links a group has settings, but WordPress prints them too weak for a
// theme with long selectors.
const COLOURED = `${ TEXT },${ CAPTION },${ WORDS },details,summary,thead,tbody,tfoot,tr,${ TOGGLE },${ TAB }`;
const COLOURS = [
	rule( COLOURED, '.has-text-color,.wp-social-link', 'color:inherit' ),
	rule( COLOURED, '.has-background,[style*=background],.wp-social-link', 'background:none' ),
	rule( HEADING, '.has-text-color', `color:var(${ HEADING_COLOUR },inherit)` ),
	rule( HEADING, '.has-background,[style*=background]', 'background:none' ),
	// A block whose link colour the user has set in the editor has the class, but no CSS from here.
	rule( 'a', '.wp-element-button,.wp-block-social-links *,.has-link-color:not(.has-custom-css,.has-custom-css>table) *', `color:var(${ LINK_COLOUR },inherit);background:none` ),
	rule( 'code,kbd', '', `color:inherit;background:${ tint( 10 ) }` ),
	rule( 'pre code', '', 'background:none' ),
];

/** For a coloured box in an article that otherwise looks like the theme. */
export const COLOUR_GUARD = [ '/* Keeps the colours of the theme out of this box. */', ...COLOURS, '/* End */' ].join( ' ' );

/** For a page or section with a look of its own. */
export const GUARD = [
	'/* Keeps the look of the theme out of this section. */',

	rule( '*', '', 'box-sizing:border-box;word-break:inherit' ),
	...COLOURS,
	rule( `${ TEXT },${ BUTTON },${ TOGGLE },${ QUESTION }`, '[style*=font-size],[class*=-font-size],.wp-block-social-links', 'font-size:inherit' ),
	rule( `${ TEXT },${ CAPTION },${ BUTTON },${ TOGGLE },${ QUESTION }`, '[style*=line-height]', 'line-height:inherit' ),
	rule( ALL, '[style*=letter-]', 'letter-spacing:inherit' ),
	rule( ALL, '[style*=transform]', 'text-transform:inherit' ),
	rule( ALL, '[style*=font-style]', 'font-style:inherit' ),
	rule( `${ HEADING },${ TEXT },thead,tbody,tfoot,tr,${ CAPTION },${ TOGGLE },summary`, '[style*=align],[class*=text-align]', 'text-align:inherit' ),
	...[ 'left', 'center', 'right' ].map( ( side ) => rule( `.has-text-align-${ side }`, '', `text-align:${ side }` ) ),
	rule( `${ TEXT },${ CAPTION },summary,${ TOGGLE }`, '[style*=font-weight]', 'font-weight:inherit' ),
	// "bolder" is not bold in themes that set their text in a light weight, such as Twenty Twenty-Five. In a heading it is.
	rule( 'strong,b', '', 'font-weight:bolder' ),
	rule( 'strong,b,th', `:is(${ HEADING }) *`, 'font-weight:700' ),
	rule( 'p', '', 'font:inherit;color:inherit;letter-spacing:inherit;text-transform:inherit', '::first-line' ),
	rule( 'p', '.has-drop-cap', 'font:inherit;color:inherit;float:none;margin:0;padding:0', '::first-letter' ),
	rule( 'p', '[style*=text-indent]', 'text-indent:0;hyphens:inherit' ),
	rule( CAPTION, '', 'font-size:.85em' ),
	rule( 'figcaption', '', 'margin:.5em 0 0;opacity:1' ),
	rule( ON_PICTURE, '', 'margin:0;padding:1em;color:#fff;font-size:13px;font-style:normal;font-weight:400;line-height:1.6;letter-spacing:normal;text-transform:none' ),
	// For a heading that somebody adds later. Those of the design have sizes of their own.
	rule( HEADING, '.wp-block-accordion-heading,[style*=font-size],[class*=-font-size]', 'font-size:1.4em' ),
	rule( HEADING, '[style*=font-weight]', 'font-weight:700' ),
	rule( HEADING, '.wp-block-accordion-heading,[style*=line-height]', 'line-height:1.25' ),

	// Lines, boxes and ornaments that the design does not have.
	...border( `${ HEADING },li,blockquote,pre,details,table,img,abbr,${ BUTTON },${ TAB },${ PULLQUOTE }` ),
	// WordPress adds "solid" to the border of a setting, but so weakly that "img{border:0}" in a theme removes the border.
	rule( '[style*=border-width]', '[style*=border-style]', 'border-style:solid' ),
	...SIDES.map( ( side ) => rule( `[style*=border-${ side }-width]`, `[style*=border-${ side }-style]`, `border-${ side }-style:solid` ) ),
	rule( BUTTON, '[style*=shadow]', 'box-shadow:none' ),
	rule( `.is-style-outline>${ BUTTON }`, '[style*=-width]', 'border:2px solid' ),
	rule( `.is-style-outline>${ BUTTON }`, '.has-text-color', 'color:inherit' ),
	rule( `.is-style-outline>${ BUTTON }`, '.has-background', 'background:none' ),
	...spacing( 'padding', `${ HEADING },p,${ CAPTION },blockquote,pre,details,${ TAB }`, [ 0, 0, 0, 0 ] ),
	...spacing( 'padding', `:is(${ HEADING },p,pre).has-background`, [ '1.25em', '2.375em', '1.25em', '2.375em' ] ), // As in WordPress.
	...spacing( 'padding', PULLQUOTE, [ '4em', 0, '4em', 0 ] ),
	rule( `${ PULLQUOTE } :is(blockquote,cite)`, '', 'margin:0' ),
	rule( `${ PULLQUOTE } p`, '', 'margin:0 0 1em' ),
	rule( '.wp-block-media-text__media', '', 'margin:0' ),
	rule( '.wp-block-media-text__content', '', 'padding:0 8%' ),
	rule( '.wp-block-cover', '.has-background,[style*=background]', 'background:none' ),
	rule( '.wp-block-cover', '[style*=min-height]', 'min-height:430px' ),
	rule( `${ HEADING },blockquote,cite,li,summary,${ BUTTON },${ PULLQUOTE }`, '', 'content:none', '::before' ),
	rule( `${ HEADING },blockquote,summary,${ BUTTON },${ PULLQUOTE }`, '', 'content:none', '::after' ),
	rule( `img,blockquote,pre,details,${ TAB },${ PULLQUOTE }`, '[style*=radius],.is-style-rounded *', 'border-radius:0' ),
	rule( 'img', '[style*=shadow]', 'box-shadow:none' ),
	rule( 'img', '', 'margin:0;padding:0' ),
	rule( '.is-style-rounded img', '[style*=radius]', 'border-radius:9999px' ),
	rule( FILLING, '', 'position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover' ),
	// Back to the width in the HTML. "auto" would enlarge small pictures that load lazily.
	rule( '.wp-block-image img', '[style^=width],[style*=";width"],.wp-block-gallery *,.wp-block-image:is(.alignwide,.alignfull) *', 'width:revert-layer' ),
	// Classic themes have one more element around a picture that stands left, right or in the middle.
	...spacing( 'margin', '.wp-block-image>figure', [ 0, 0, 0, 0 ] ),
	rule( 'figure.aligncenter', '', 'width:auto;margin-inline:auto' ),
	rule( '.wp-block-image>.alignleft', '[style*="margin:"],[style*=margin-right]', 'margin-right:2em' ),
	rule( '.wp-block-image>.alignright', '[style*="margin:"],[style*=margin-left]', 'margin-left:2em' ),
	rule( '.wp-block-gallery', '.is-cropped', 'align-items:flex-start' ),
	rule( 'hr', '.is-style-dots', 'display:block;height:0;border:0;border-top:2px solid;background:none;opacity:1' ),
	rule( 'hr', '.is-style-dots', 'content:none', '::before' ),
	rule( 'hr', '', 'content:none', '::after' ),
	rule( 'hr', '.has-text-color', 'color:inherit' ),
	rule( DOTS, '', 'display:block;width:auto;height:auto;border:0;background:none;line-height:1;text-align:center;opacity:1' ),
	rule( DOTS, '', 'content:"···";color:inherit;font:1.5em serif;letter-spacing:2em;padding-left:2em', '::before' ),
	rule( 'hr', '.is-style-wide,.is-style-dots,.alignwide,.alignfull', 'width:100px' ),
	rule( 'hr.is-style-wide', '', `width:100%;max-width:var(${ WIDTH },none)` ),
	rule( TOGGLE, '', 'border:0;border-radius:0;box-shadow:none;white-space:normal' ),
	rule( '.wp-block-accordion-heading__toggle', '', 'display:flex;width:100%' ),
	...spacing( 'padding', '.wp-block-accordion-heading__toggle', [ '.5em', 0, '.5em', 0 ] ),
	...spacing( 'padding', '.wp-block-tab-list button', [ '.5em', '1em', '.5em', '1em' ] ),
	rule( 'summary', '', 'display:list-item;list-style:inside disclosure-closed;margin:0;padding:0;border:0' ),
	rule( '[open]>summary', '', 'list-style-type:disclosure-open' ),

	// Links in text are underlined, buttons are not.
	rule( `:is(${ HEADING },${ TEXT },cite,figcaption) a`, '', 'text-decoration:underline;border:0;padding:0;box-shadow:none;font-weight:inherit' ),
	rule( BUTTON, '[style*=decoration]', 'text-decoration:none' ),

	// Lists have their markers, tables their cells, and code and stripes a tint of the text colour.
	rule( 'ul.wp-block-list', '[style*=list-style]', 'list-style:disc' ),
	rule( 'ol.wp-block-list', '[style*=list-style],[type]', 'list-style:decimal' ),
	rule( 'li', '', 'color:inherit', '::marker' ),
	rule( '.wp-block-social-links', '', 'list-style:none;padding:0' ),
	rule( '.wp-block-social-links', '[class*=-icon-size]', 'font-size:24px' ),
	rule( '.wp-block-social-links a', '', 'color:inherit;background:none;border:0;box-shadow:none;text-decoration:none' ),
	rule( '.wp-block-list', '[style*="padding:"],[style*=padding-left],[style*=padding-right]', 'padding-inline:1.5em 0' ),
	rule( '.wp-block-list', '[style*="padding:"],[style*=padding-top]', 'padding-top:0' ),
	rule( '.wp-block-list', '[style*="padding:"],[style*=padding-bottom]', 'padding-bottom:0' ),
	rule( '.wp-block-list', '[style*=margin-left]', 'margin-inline:0' ),
	...spacing( 'margin', `li,${ TAB }`, [ 0, 0, 0, 0 ] ),
	...spacing( 'padding', 'li', [ 0, 0, 0, 0 ] ),
	rule( 'li>:is(ul,ol)', '', 'margin-block:0' ),
	rule( 'table', '', 'margin:0' ),
	rule( 'td,th', '', 'padding:.5em;vertical-align:middle;white-space:normal' ),
	rule( '.wp-block-table:not(.is-style-stripes) table:not([style*=border-]) :is(td,th)', '', `border:1px solid ${ tint( 25 ) }` ),
	rule( 'table[style*=border-width] :is(thead,tbody,tfoot,tr,td,th)', '', 'border-width:inherit' ),
	rule( '.is-style-stripes,.is-style-stripes :is(td,th)', '', 'border:0' ),
	rule( '.is-style-stripes tbody tr:nth-child(odd)', '', `background:${ tint( 8 ) }` ),
	rule( 'code,kbd', '', 'padding:.1em .3em;border:0;border-radius:3px;box-shadow:none;font-size:.9em;line-height:inherit' ),
	rule( 'pre code', '', 'border:0;padding:0;font-size:inherit' ),
	rule( 'pre,pre code', '', 'white-space:pre-wrap;overflow-wrap:break-word' ),
	rule( 'mark', '', 'padding:0' ),
	rule( 'sub,sup', '', 'line-height:0' ),

	// Distances between blocks. A box without a distance of its own has 24px, as in WordPress, and not that of the section around
	// it. The answer of an accordion follows its question directly, also while it is closed.
	`& :where(:is(${ BOX })>*){${ GAP }:24px}`,
	`& :where(${ CHILD }){margin-block:0}`,
	`& :where(${ NEXT_CHILD }){margin-block-start:var(${ GAP })}`,
	'& :where(.wp-block-accordion-panel){margin-block-start:0}',
	rule( INNER, '', 'max-width:none;margin:0;padding:0' ),
	rule( INNER, '.has-custom-content-position>*', 'width:100%' ),
	onClassicPage( rule( PLACED, `${ ALIGNED },[style*=margin-left],[style*=margin-right]`, 'margin-inline:0' ) ),
	onClassicPage( rule( 'hr', '[style*=margin-left]', 'margin-inline:auto' ) ),
	onClassicPage( rule( PLACED, `${ ALIGNED },.is-layout-constrained>*`, 'max-width:none' ) ),
	onClassicPage( rule( '.is-layout-constrained:not(.wp-block-cover)>*', ALIGNED, `max-width:var(${ WIDTH })` ) ),
	onClassicPage( rule( ':is(.wp-block-group__inner-container,.wp-block-cover__inner-container)>*', `${ ALIGNED },hr,[style^=width],[style*=";width"]`, 'width:auto' ) ),
	onClassicPage( rule( CHILD, '[style*=margin-bottom]', 'margin-block-end:0' ) ),
	onClassicPage( rule( CHILD, '[style*=margin-top]', 'margin-block-start:0' ) ),
	onClassicPage( rule( NEXT_CHILD, '[style*=margin-top],.wp-block-accordion-panel', `margin-block-start:var(${ GAP })` ) ),

	'/* End */',
].join( ' ' );

/** What the section itself starts from, so that the page around it does not decide. */
export const NEUTRAL = 'font-weight: 400; font-style: normal; letter-spacing: normal; text-transform: none; word-break: normal; overflow-wrap: break-word; hyphens: manual;';

/** Finds a guard in a block's CSS, also one written by an older version of this skill. */
export const GUARD_PATTERN = '\\/\\* Keeps the (?:look|colours) of the theme[^]*?\\/\\* End \\*\\/';

/** Tells whether a block from rebuild() is a page or section with a look of its own. */
export const hasGuard = ( { attributes } ) => Boolean( attributes.style?.css?.includes( GUARD ) );
