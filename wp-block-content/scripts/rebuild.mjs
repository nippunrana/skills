/**
 * Turns markup as written into the blocks WordPress itself would save.
 *
 * Words, links and images come from the HTML, settings from the block comment, and WordPress's own save()
 * functions write the classes and inline styles. The editor's "Attempt recovery" button does the same.
 */
import { isSameColour, toHex } from './colours.mjs';
import { COLOUR_GUARD, GAP, GUARD, GUARD_PATTERN, HEADING_COLOUR, LINK_COLOUR, NEUTRAL, WIDTH } from './guard.mjs';
import { findIgnoredSettings, findLost, hasSettingFor } from './markup.mjs';

// Some settings can be read from the first tag, so <h3> without "level":3 is still an h3.
function settingsFromTag( name, html ) {
	const tag = html.match( /<([a-z][a-z0-9]*)/i )?.[ 1 ].toLowerCase();
	if ( /heading$/.test( name ) && /^h[1-6]$/.test( tag ?? '' ) ) return { level: Number( tag[ 1 ] ) };
	if ( name === 'core/list' && tag === 'ol' ) return { ordered: true };
	if ( /^core\/(group|cover)$/.test( name ) && tag ) return { tagName: tag };
	return {};
}

// In some popular themes, such as OceanWP and Twenty Twenty, 1rem is 10px instead of 16px. That would shrink the whole design.
const toPx = ( css ) =>
	css.replace( /(?<![\w-])(-?(?:\d+\.?\d*|\.\d+))rem\b/g, ( match, size ) => `${ Number( ( size * 16 ).toFixed( 2 ) ) }px` );

const getTextColour = ( { textColor, style } ) => ( textColor ? `var:preset|color|${ textColor }` : style?.color?.text );

// The text colour of a block with a look of its own, which means that it sets both background and text.
function getOwnTextColour( name, { style: { color = {}, background = {} } = {}, ...attributes } ) {
	const hasBackground =
		attributes.backgroundColor || attributes.gradient || color.background || color.gradient || background.gradient || name === 'core/cover';
	return hasBackground && getTextColour( { ...attributes, style: { color } } );
}

// Many themes give headings and links a colour of their own, so on a dark section with white text they stay dark.
// A block with a look of its own therefore passes its text colour on to them, unless they have their own.
function passOnTextColour( attributes, text ) {
	const own = { color: { text } };
	return { ...attributes, style: { ...attributes.style, elements: { heading: own, link: own, ...attributes.style?.elements } } };
}

// Some themes ignore a setting or overrule it. For them the checker repeats it as CSS on the block.
// The parts always stand in this order: the gap, the colour of links and headings, what a section starts from, declarations
// written by hand, what the children need to know, the guard, rules written by hand, wrapping in an accordion. WordPress wants
// declarations before rules, and of two rules the later wins.
const CSS_PARTS = new RegExp(
	[
		`^(gap: [^;{}]+;)?`, `(${ LINK_COLOUR }: [^;{}]+;)?`, `(?:${ HEADING_COLOUR }: [^;{}]+;)?`, `(?:${ NEUTRAL })?`, `([^&]*?)`,
		`(?:& > \\* \\{ --wpbc-[^{}]*\\})?`, `(?:${ GUARD_PATTERN })?`, `(&[^]*?)??`, `(?:& button \\{ white-space: normal; \\})?$`,
	].join( '\\s*' )
);
// HTML keeps the size of a small picture beside a long text. WordPress squeezes it, and a round portrait becomes an oval. With this
// the text gives way first, and the picture only if the longest word does not fit. A second run finds it among the declarations.
const GIVE_WAY = 'flex-shrink: 999 !important;';
const isPicture = ( { name } ) => name === 'core/image';
const isSmall = ( { attributes: { width } } ) => /^[\d.]+px$/.test( width ) && parseFloat( width ) <= 200;
export const isAddedCss = ( css ) => {
	const [ , , , declarations, rules ] = css.match( CSS_PARTS );
	return ! declarations.replace( GIVE_WAY, '' ) && ! rules;
};
const toVariables = ( value ) => value.replace( /var:preset\|([\w-]+)\|([\w-]+)/g, 'var(--wp--preset--$1--$2)' );

// Inside a section, CSS written by hand has to win against the theme as well.
const asImportant = ( css ) =>
	css.replace( /((?:^|[;{])\s*[\w-]+\s*:)((?:"[^"]*"|'[^']*'|\([^()]*\)|[^;{}"'()])+)(?=[;}]|$)/g, ( rule, name, value ) =>
		value.includes( '!important' ) ? rule : `${ name }${ value.trimEnd() } !important`
	);

/** Tells whether the blocks inside stand below each other, with margins between them. Rows and grids use gap instead. */
export const isStack = ( { name, attributes }, { getBlockType } ) => {
	const { layout } = getBlockType( name ).supports;
	return Boolean( layout ) && ! /^(flex|grid)$/.test( attributes.layout?.type ?? layout.default?.type );
};

// `around` tells what the blocks around this one have: a text colour, a guard, a heading colour of their own, or a small picture in the same row.
function repeatAsCss( block, wpBlocks, around = {} ) {
	const { name, innerBlocks } = block;
	const own = getOwnTextColour( name, block.attributes );
	// In a tinted box with the text colour of the page, headings and links keep the colours that the page gives them.
	const isOtherColour = own && ! isSameColour( own, around.text );
	const { supports } = wpBlocks.getBlockType( name );
	const passesOn = isOtherColour && supports.color?.heading;
	const attributes = passesOn ? passOnTextColour( block.attributes, own ) : block.attributes;
	const { layout = {}, style = {} } = attributes;
	// One distance, or one between rows and one between columns.
	const { blockGap } = style.spacing ?? {};
	const { top: rowGap, left: columnGap } = typeof blockGap === 'string' ? { top: blockGap, left: blockGap } : ( blockGap ?? {} );
	const isRowOrGrid = Boolean( supports.spacing?.blockGap ) && ! isStack( block, wpBlocks );
	const hasTextLink = () => /<a\s(?![^>]*wp-block-button__link)/i.test( wpBlocks.serialize( block ) );
	// Kadence and GeneratePress ignore blockGap in rows and grids and leave 9px between cards. A grid with both settings calculates
	// its columns for a gap of 24px there. A larger gap between columns would push out the last one.
	const atMost24 = ( size ) => ( ! /^[\d.]+(px)?$/.test( size ) ? `min(${ size }, 24px)` : parseFloat( size ) > 24 ? '24px' : size );
	const between = layout.columnCount && layout.minimumColumnWidth ? atMost24 : String;
	const getGap = ( row = '0', column = '0' ) => ( between( column ) === row ? row : `${ row } ${ between( column ) }` );
	// The outermost block with a look of its own gets the guard, which also covers the boxes inside. A box that sets colours but no
	// text size belongs to an article that looks like the theme, so there only the colours are kept.
	const pictures = innerBlocks.filter( isPicture );
	const holdsElements = innerBlocks.length > 0 || /^core\/(table|pullquote)$/.test( name );
	const hasOwnLook = Boolean( own && ( holdsElements || hasTextLink() ) );
	const isSection = hasOwnLook && /^core\/(group|cover|columns|column|media-text)$/.test( name ) && Boolean( style.typography?.fontSize ) && around.guard !== 'all';
	const guard = isSection ? 'all' : around.guard ?? ( hasOwnLook ? 'colours' : undefined );
	const isInSection = around.guard === 'all';
	// Links and headings in the text colour follow it, also when the user changes it later.
	const headingColour = style.elements?.heading?.color?.text;
	const link = style.elements?.link?.color?.text ?? ( hasOwnLook && isOtherColour ? own : undefined );
	const linkCss = link && ( hasOwnLook || hasTextLink() ) && ( link === own ? 'currentcolor' : link );
	const headingCss = guard && ( headingColour === own ? own && around.hasHeadingColour && 'initial' : headingColour );
	// WordPress prints the margins that keep them apart only for some themes.
	const forChildren = ( isSection || isInSection ) && isStack( block, wpBlocks ) && [
		rowGap && `${ GAP }: ${ toVariables( rowGap ) } !important;`,
		layout.type === 'constrained' && `${ WIDTH }: ${ layout.contentSize ?? 'none' };`,
	].filter( Boolean ).join( ' ' );

	// Without the setting, a gap in the CSS was written by hand. CSS from hand stays, and nothing is added that it already sets.
	const [ , oldGap, , oldDeclarations, oldRules = '' ] = ( style.css ?? '' ).match( CSS_PARTS );
	const isOwnGap = oldGap && ! ( isRowOrGrid && blockGap );
	const [ declarations, rules ] = [ isOwnGap ? `${ oldGap } ${ oldDeclarations }`.trim() : oldDeclarations, oldRules ].map( ( written ) =>
		guard ? asImportant( written ) : written
	);
	const css = [
		isRowOrGrid && blockGap && ! /gap\s*:/.test( declarations ) && `gap: ${ toVariables( getGap( rowGap, columnGap ) ) };`,
		linkCss && ! declarations.includes( LINK_COLOUR ) && `${ LINK_COLOUR }: ${ toVariables( linkCss ) };`,
		headingCss && `${ HEADING_COLOUR }: ${ toVariables( headingCss ) };`,
		isSection && NEUTRAL,
		around.hasSmallPicture && ! isPicture( block ) && ! declarations.includes( 'flex' ) && GIVE_WAY,
		declarations,
		forChildren && `& > * { ${ forChildren } }`,
		guard !== around.guard && ( isSection ? GUARD : COLOUR_GUARD ),
		rules,
		// Hello Elementor keeps the text of buttons on one line, and a question is a button. A long one is wider than a phone.
		name === 'core/accordion' && ! rules.includes( 'white-space' ) && '& button { white-space: normal; }',
	].filter( Boolean ).join( ' ' );
	// Block themes with "fluid" type shrink every size on phones, 16px to 14px. WordPress leaves a size with a plus sign alone,
	// and the sidebar shows it as 16 px.
	const { typography = {} } = style;
	const fontSize = ( isSection || isInSection ) && /^[\d.]+px$/.test( typography.fontSize ) ? `+${ typography.fontSize }` : typography.fontSize;
	// WordPress 7.2 also takes CSS for phones, tablets and the mouse-over: "@mobile":{"css":"…"}.
	const states = Object.entries( style ).filter( ( [ , state ] ) => guard && state?.css && asImportant( state.css ) !== state.css );
	const stateCss = Object.fromEntries( states.map( ( [ key, state ] ) => [ key, { ...state, css: asImportant( state.css ) } ] ) );
	const isSame = css === ( style.css ?? '' ) && fontSize === typography.fontSize && ! states.length;
	return {
		...block,
		attributes: isSame ? attributes : { ...attributes, style: { ...style, ...stateCss, ...( fontSize && { typography: { ...typography, fontSize } } ), css: css || undefined } },
		innerBlocks: innerBlocks.map( ( inner ) =>
			repeatAsCss( inner, wpBlocks, {
				text: getTextColour( attributes ) ?? around.text,
				guard,
				hasHeadingColour: around.hasHeadingColour || Boolean( headingCss ),
				hasSmallPicture: layout.type === 'flex' && layout.orientation !== 'vertical' && pictures.length === 1 && isSmall( pictures[ 0 ] ),
			} )
		),
	};
}

// GeneratePress, Hello Elementor, OceanWP and Neve leave no space below boxes, accordions and buttons, so the next text sticks
// to them. A margin on the block itself shows in every theme, and it does not add up with the margins around it. Plain images
// and tables stay as the theme has them, unless the block around them sets a gap.
const FLOW = /^core\/(group|column|cover|media-text|details|accordion-panel)$/;
const BOX = /^core\/(group|columns|cover|media-text|accordion|details|buttons)$/;
const TEXT = /^core\/(paragraph|heading|list|quote|pullquote|code|preformatted|verse)$/;
function keepApart( blocks, getBlockType, parent ) {
	const { layout, style: around } = parent?.attributes ?? {};
	const isFlow = ! parent || ( FLOW.test( parent.name ) && ! /^(flex|grid)$/.test( layout?.type ) );
	const gap = around?.spacing?.blockGap;
	return blocks.map( ( block, index ) => {
		const { align, style = {} } = block.attributes;
		const next = blocks[ index + 1 ];
		const isSet = style.spacing?.margin?.bottom ?? next?.attributes.style?.spacing?.margin?.top;
		const needsSpace = typeof gap === 'string' ? parseFloat( gap ) !== 0 && ! TEXT.test( block.name ) : BOX.test( block.name );
		const margin = { ...style.spacing?.margin, bottom: typeof gap === 'string' ? gap : '24px' };
		const canHaveIt = isFlow && next && ! /^(full|left|right)$/.test( align ) && getBlockType( block.name )?.supports.spacing?.margin;
		const attributes =
			canHaveIt && needsSpace && isSet === undefined
				? { ...block.attributes, style: { ...style, spacing: { ...style.spacing, margin } } }
				: block.attributes;
		return { ...block, attributes, innerBlocks: keepApart( block.innerBlocks, getBlockType, block ) };
	} );
}

/**
 * @param {string} source  Block markup as written.
 * @param {Array}  written Its block comments, from readComments().
 * @param {Object} editor  { wp, window } from loadEditor().
 * @return {{blocks: Array, lost: Array<{line: number, text: string}>}} The blocks, each with a `line`, and everything in the
 *         source that they do not contain.
 */
export function rebuild( source, written, { wp, window } ) {
	const { createBlock, getBlockType, getBlockTypes, getSaveContent, parse, serialize } = wp.blocks;
	const { RichTextData } = wp.richText;
	const lost = [];

	// Colours as hex and sizes in px, in settings and in the style attributes of the HTML.
	const steady = ( css ) => toHex( toPx( css ) );
	const steadyTags = ( html ) => html.replace( /(<[a-z][^<>]*\sstyle=")([^"]*)"/gi, ( match, start, css ) => `${ start }${ steady( css ) }"` );
	const steadyDeep = ( value ) => {
		if ( typeof value === 'string' ) return steady( value );
		if ( Array.isArray( value ) ) return value.map( steadyDeep ); // Such as the two colours of a duotone filter.
		if ( ! value || typeof value !== 'object' ) return value;
		return Object.fromEntries( Object.entries( value ).map( ( [ key, child ] ) => [ key, key === 'css' ? toPx( child ) : steadyDeep( child ) ] ) );
	};
	const withSteadyValues = ( attributes ) =>
		Object.fromEntries(
			Object.entries( attributes ).map( ( [ key, value ] ) => {
				if ( value instanceof RichTextData ) {
					const html = value.toHTMLString();
					return [ key, steadyTags( html ) === html ? value : RichTextData.fromHTMLString( steadyTags( html ) ) ];
				}
				return [ key, /^(style|layout|width|height)$|colou?r|gradient/i.test( key ) ? steadyDeep( value ) : value ];
			} )
		);

	const missingFrom = ( block, { originalContent } ) => findLost( originalContent, getSaveContent( block.name, block.attributes, [] ), window );
	const ignoredBy = ( block, settings ) =>
		findIgnoredSettings( settings, serialize( { ...block, innerBlocks: [], innerContent: undefined } ), getBlockType( block.name ).attributes );
	const report = ( { line, name }, missing, ignored ) => {
		const kinds = { text: 'the text', class: 'the class', style: 'the inline style', comment: 'the HTML comment' };
		const items = missing.map( ( { kind, value } ) => `${ kinds[ kind ] ?? `the attribute ${ kind }` } "${ value.slice( 0, 100 ) }"` );
		const settings = ignored.map( ( setting ) => {
			const expected = getBlockType( name ).attributes[ setting.split( '.' )[ 0 ] ]?.type;
			return `the setting "${ setting }": ${ expected ? `this block expects ${ expected } there` : 'this block has no such setting' }`;
		} );
		lost.push( ...[ ...items, ...settings ].map( ( text ) => ( { line, text: `${ name }: ${ text }` } ) ) );
	};

	// Older formats, such as a list without list-item blocks: takes WordPress's own conversion if that keeps the content.
	// WordPress drops some settings on the way and does not recognise an old format next to new settings. So the
	// format is also tried without its settings, and those the block still knows are put back afterwards.
	function convert( comment, migrated, innerBlocks ) {
		const { name, settings, start, end, line } = comment;
		const known = getBlockType( name ).attributes;
		const markup = source.slice( start, end );
		const html = markup.replace( /^<!--[^]*?-->/, '' );
		const bare = parse( `<!-- wp:${ name.replace( 'core/', '' ) } ${ JSON.stringify( settingsFromTag( name, html ) ) } -->${ html }`, options )[ 0 ];
		const withLine = ( block ) => ( { ...block, line, innerBlocks: block.innerBlocks.map( withLine ) } );
		for ( const older of [ migrated, bare ] ) {
			if ( ! older?.isValid || older.name !== name ) continue;
			const dropped = new Set( ignoredBy( older, settings ).map( ( setting ) => setting.split( '.' )[ 0 ] ) );
			const putBack = Object.fromEntries( Object.entries( settings ).filter( ( [ key ] ) => dropped.has( key ) && known[ key ] ) );
			const children = older.innerBlocks.length === innerBlocks.length ? innerBlocks : older.innerBlocks.map( withLine );
			const block = { ...createBlock( name, withSteadyValues( { ...older.attributes, ...putBack } ), children ), line };
			const missing = findLost( markup, serialize( block ), window ).filter( ( { kind } ) => kind !== 'class' && kind !== 'style' );
			if ( ! missing.length ) return block;
		}
	}

	// `current` was read as today's format only, `migrated` also with the older formats WordPress still knows.
	function settle( current, migrated ) {
		const comment = current.written;
		if ( current.name === 'core/missing' ) return { ...current, line: comment?.line ?? 0 };
		const { line, settings } = comment;
		const sameShape = current.innerBlocks.length === migrated.innerBlocks.length;
		const innerBlocks = current.innerBlocks.map( ( child, index ) => settle( child, sameShape ? migrated.innerBlocks[ index ] : child ) );
		const known = getBlockType( current.name ).attributes;
		// Settings that WordPress reads from the HTML alone. Written in the comment, they are meant just as much.
		const readFromHtml = Object.fromEntries( Object.entries( settings ).filter( ( [ key ] ) => known[ key ]?.source ) );
		// After a change in the comment, the class for the old value is still in the HTML. WordPress would keep both, and
		// alignfull next to alignwide stays full width. The comment counts.
		const own = settings.className?.split( /\s+/ ) ?? [];
		const names = [ ...new Set( [ ...own, ...( current.attributes.className?.split( /\s+/ ) ?? [] ) ] ) ];
		const isOutdated = ( token ) => ! own.includes( token ) && hasSettingFor( token, settings );
		const outdated = names.filter( isOutdated );
		if ( known.className && own.length + outdated.length > 0 ) {
			readFromHtml.className = names.filter( ( token ) => ! outdated.includes( token ) ).join( ' ' ) || undefined;
		}

		if ( current.isValid && ! Object.keys( readFromHtml ).length ) {
			const block = { ...migrated, attributes: withSteadyValues( migrated.attributes ), line };
			if ( sameShape ) block.innerBlocks = innerBlocks;
			if ( block.innerContent ) block.innerContent = block.innerContent.map( ( part ) => part && steadyTags( part ) );
			report( comment, [], ignoredBy( block, settings ) );
			return block;
		}

		// A block written without any HTML has nothing to read. WordPress would take that as "off", and a video would
		// get no controls. Leaving these settings out gives them their defaults.
		const isBare = ! current.originalContent.trim();
		const found = Object.entries( current.attributes ).filter( ( [ key ] ) => ! isBare || ! known[ key ]?.source );
		const attributes = { ...Object.fromEntries( found ), ...readFromHtml };
		for ( const [ key, value ] of Object.entries( settingsFromTag( current.name, current.originalContent ) ) ) {
			if ( settings[ key ] === undefined ) attributes[ key ] = value;
		}
		const block = { ...createBlock( current.name, withSteadyValues( attributes ), innerBlocks ), line };
		const missing = missingFrom( block, current ).filter( ( { kind, value } ) => kind !== 'class' || ! isOutdated( value ) );
		const ignored = ignoredBy( block, settings );

		const converted = missing.length + ignored.length > 0 && convert( comment, migrated, innerBlocks );
		if ( converted ) {
			report( comment, [], ignoredBy( converted, settings ) );
			return converted;
		}
		report( comment, missing, ignored );
		return block;
	}

	const options = { __unstableSkipMigrationLogs: true };

	// Gives each block its comment as written, in document order.
	let position = 0;
	const annotate = ( block ) => {
		if ( block.name === 'core/missing' && ! block.attributes.originalName ) return;
		block.written = written[ position++ ];
		if ( block.name === 'core/missing' ) {
			while ( written[ position ]?.start < block.written.end ) position++;
		}
		block.innerBlocks.forEach( annotate );
	};

	const migrated = parse( source, options );
	const types = getBlockTypes();
	const olderFormats = types.map( ( type ) => type.deprecated );
	types.forEach( ( type ) => ( type.deprecated = [] ) );
	const current = parse( source, options );
	types.forEach( ( type, index ) => ( type.deprecated = olderFormats[ index ] ) );
	current.forEach( annotate );
	const settled = current.map( ( block, index ) => settle( block, migrated[ index ] ) );
	const blocks = keepApart( settled, getBlockType ).map( ( block ) => repeatAsCss( block, wp.blocks ) );
	return { blocks, lost };
}

/** The markup to save. When a post is opened, WordPress updates a few settings, such as isUserOverlayColor of a cover. Done here, the post stays unchanged later. */
export const toMarkup = ( blocks, { parse, serialize } ) => `${ serialize( parse( serialize( blocks ), { __unstableSkipMigrationLogs: true } ) ) }\n`;
