/**
 * Finds problems that WordPress accepts without a word but that hurt the published page.
 */
import { contrast, isSameColour, luminance } from './colours.mjs';
import { findExternal } from './external.mjs';
import { COLOUR_GUARD, GUARD_PATTERN, hasGuard } from './guard.mjs';
import { hasSettingFor } from './markup.mjs';
import { isImportable, isInLibrary, isPlaceholder, isSeeThrough, needsUpload, PICTURE, slotOf } from './pictures.mjs';
import { isAddedCss, isStack } from './rebuild.mjs';

const TEXT_BLOCKS = /^core\/(paragraph|heading|list-item|button|table|details|accordion-heading|pullquote|verse|preformatted|code)$/;
const HAS_NATIVE_BLOCK = 'h1, h2, h3, h4, h5, h6, p, li, blockquote, table, img';
const STRIPPED_FOR_NON_ADMINS = 'style, script, iframe, svg, form, input, select, textarea, object, embed, link';
const WEB_ADDRESS = /^(https?:)?\/\/|^\/wp-content\//i;

const tagsOf = ( elements ) => [ ...new Set( [ ...elements ].map( ( { localName } ) => `<${ localName }>` ) ) ].join( ', ' );

function* walk( blocks, parents = [] ) {
	for ( const block of blocks ) {
		yield { block, parents };
		yield* walk( block.innerBlocks, [ ...parents, block ] );
	}
}

// Text is judged against the nearest background around it. A preset or gradient counts as "set, colour unknown".
function lintColours( blocks, warn ) {
	const presets = { black: '#000000', white: '#ffffff' };
	const colour = ( value, slug ) => {
		if ( slug ) return presets[ slug ] ?? 'preset';
		return value && ( /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test( value ) ? value : 'other' );
	};
	const isHex = ( value ) => value?.startsWith( '#' );
	const alreadyWarned = new Set();

	const visit = ( list, around ) => {
		for ( const block of list ) {
			const { attributes, name } = block;
			const { color = {}, background = {}, elements = {} } = attributes.style ?? {};
			const now = { ...around };
			const isInLetters = background.backgroundClip === 'text';
			const hasImage = attributes.gradient || color.gradient || ( background.gradient && ! isInLetters ) || background.backgroundImage || name === 'core/cover';
			const ownText = colour( color.text, attributes.textColor );
			const ownBackground = hasImage ? 'other' : colour( color.background, attributes.backgroundColor );
			if ( ownBackground ) Object.assign( now, { background: ownBackground, text: ownText, setBy: block } );
			// A box with another text colour than around it passes that on to its headings and links, see rebuild.mjs.
			if ( ownBackground && ! isSameColour( ownText, around.text ) ) Object.assign( now, { heading: undefined, link: ownText } );
			if ( ownText ) now.text = ownText;
			if ( elements.heading?.color?.text ) now.heading = elements.heading.color.text;
			if ( elements.link?.color?.text ) now.link = elements.link.color.text;

			const { link } = now;
			const hasLink = name !== 'core/button' && /<a\s/i.test( JSON.stringify( attributes ) );
			if ( hasLink && link !== now.text && isHex( link ) && isHex( now.background ) && contrast( link, now.background ) < 4.5 ) {
				const pair = `${ link } on ${ now.background }`;
				if ( ! alreadyWarned.has( pair ) ) warn( block, `link colour ${ pair } has contrast ${ contrast( link, now.background ).toFixed( 2 ) }:1; it needs 4.5:1.` );
				alreadyWarned.add( pair );
			}

			if ( TEXT_BLOCKS.test( name ) ) {
				const text = ( name === 'core/heading' && ! ownText && colour( now.heading ) ) || now.text;
				const needed = name === 'core/heading' ? 3 : 4.5;
				if ( now.background && ! text ) {
					if ( ! alreadyWarned.has( now.setBy ) ) warn( now.setBy, 'has a background but no text colour, so on some themes its text will be unreadable. Set both.' );
					alreadyWarned.add( now.setBy );
				} else if ( isHex( text ) && isHex( now.background ) && contrast( text, now.background ) < needed ) {
					warn( block, `text ${ text } on ${ now.background } has contrast ${ contrast( text, now.background ).toFixed( 2 ) }:1; it needs ${ needed }:1.` );
				} else if ( isHex( text ) && ! now.background && ( luminance( text ) > 0.6 || luminance( text ) < 0.03 ) ) {
					warn( block, `has text colour ${ text } but no background around it, so it can disappear on a ${ luminance( text ) > 0.6 ? 'light' : 'dark' } theme.` );
				}
			}
			visit( block.innerBlocks, now );
		}
	};
	visit( blocks, {} );
}

// Whatever has no value of its own takes the one of the theme.
function lintLook( block, parents, wpBlocks, warn ) {
	const { name, attributes } = block;
	const { typography = {}, color = {}, spacing = {}, border = {}, css = '' } = attributes.style ?? {};
	const missing = ( values ) => Object.keys( values ).filter( ( key ) => values[ key ] === undefined ).map( ( key ) => `"${ key }"` ).join( ', ' );
	const { fontSize, lineHeight, fontWeight } = typography;
	if ( attributes.fontFamily || typography.fontFamily || /font-family/.test( css ) ) warn( block, 'sets a font. Fonts come from the theme, so leave it out and tell the user which one the design has.' );
	if ( name === 'core/group' && /^(section|aside|header|footer|main|nav|article)$/.test( attributes.tagName ) ) {
		warn( block, `is a <${ attributes.tagName }>, which many themes style as a part of their own layout. Leave out "tagName" and use <div>.` );
	}
	if ( attributes.align === 'full' && css.includes( COLOUR_GUARD ) ) {
		warn( block, 'has colours of its own but no "fontSize", so sizes, headings and distances in it are those of the theme. For a page with a look of its own set "fontSize" and "lineHeight" in "typography".' );
	}
	if ( ! hasGuard( block ) && ! parents.some( hasGuard ) ) return;

	if ( hasGuard( block ) && missing( { lineHeight } ) ) warn( block, 'has a "fontSize" but no "lineHeight", so the lines are as far apart as in the theme.' );
	if ( /^core\/(heading|accordion-heading)$/.test( name ) && missing( { fontSize, fontWeight } ) ) warn( block, `has no ${ missing( { fontSize, fontWeight } ) }. Take the values from the design and set them in "typography".` );
	if ( name === 'core/button' ) {
		const { text, background = color.gradient } = color;
		const isOutline = /is-style-outline/.test( attributes.className );
		const values = missing( { text, ...( ! isOutline && { background } ), padding: spacing.padding, radius: border.radius, fontWeight } );
		if ( values ) warn( block, `has no ${ values } of its own, so it takes the look of the theme's buttons.` );
	}
	const parts = block.innerBlocks.length + ( name === 'core/details' || String( attributes.citation ?? '' ) ? 1 : 0 );
	if ( parts > 1 && wpBlocks.getBlockType( name ).supports.spacing?.blockGap && name !== 'core/accordion-item' && spacing.blockGap === undefined ) {
		warn( block, 'has no "blockGap" of its own, so its parts are not as far apart as in the design. Set it in "spacing".' );
	}
	const box = parents.at( -1 );
	const above = box?.innerBlocks[ box.innerBlocks.indexOf( block ) - 1 ];
	const isZero = ( size ) => parseFloat( size ) === 0;
	const isApart = above && isStack( box, wpBlocks ) && ! isZero( box.attributes.style?.spacing?.blockGap );
	if ( isApart && isZero( spacing.margin?.top ) && isZero( above.attributes.style?.spacing?.margin?.bottom ?? 0 ) ) {
		warn( block, 'has a top margin of 0, which cancels the distance to the block above. Leave the margin out, or set the distance of the design.' );
	}
	const presets = [ ...JSON.stringify( attributes ).matchAll( /"(fontSize|textColor|backgroundColor|borderColor|gradient)":"([a-z][\w-]*)"|var:preset\|[\w-]+\|[\w-]+/g ) ].map( ( [ match ] ) => match );
	if ( presets.length ) warn( block, `uses ${ [ ...new Set( presets ) ].join( ', ' ) }, whose value comes from the theme. Write the value itself.` );
}

// One group around the whole page holds its look together. Anything beside it looks like the theme.
function lintPage( blocks, warn ) {
	const own = blocks.filter( hasGuard );
	const others = blocks.filter( ( block ) => ! hasGuard( block ) && ! /^core\/(more|nextpage)$/.test( block.name ) );
	if ( own.length > 1 || own.some( ( { attributes } ) => attributes.align === 'full' && others.length ) ) {
		warn( own[ 0 ], `starts one of ${ own.length + others.length } separate parts of the page. If the whole page has a look of its own, put all of them into one group that sets its background, text colour, "fontSize" and "lineHeight". Outside of it the theme decides.` );
	}
}

// Themes disagree on how wide text and "wide" blocks are inside a full-width section, so a section sets its own width.
function lintWidth( { name, attributes, innerBlocks, line }, parents, warn ) {
	const isSection = ( block ) => /^core\/(group|cover)$/.test( block.name );
	if ( attributes.align === 'wide' && parents.some( isSection ) ) {
		warn( { name, line }, 'is "wide" inside a section, which sticks out of the screen in some themes. Remove "align" and widen the section itself: "layout":{"type":"constrained","contentSize":"1120px"}.' );
	}
	const holdsText = innerBlocks.some( ( child ) => TEXT_BLOCKS.test( child.name ) );
	const parent = parents.at( -1 );
	const fillsScreen = attributes.align === 'full' || ( parent?.attributes.align === 'full' && parent.attributes.layout?.type !== 'constrained' );
	if ( fillsScreen && isSection( { name } ) && holdsText && ! attributes.layout?.contentSize && ! /^(flex|grid)$/.test( attributes.layout?.type ) ) {
		warn( { name, line }, 'is full width without a width for its text, which then runs across the whole screen in some themes. Set "layout":{"type":"constrained","contentSize":"700px"}.' );
	}
}

const without = ( value, [ key, ...rest ] ) => ( value?.[ key ] === undefined ? value : { ...value, [ key ]: rest.length ? without( value[ key ], rest ) : undefined } );

// WordPress writes nearly every style setting into the HTML of a block, also those that its sidebar does not offer. A few it adds
// only while printing the page, and only to blocks that support them. On other blocks those are kept, but nothing happens.
function lintStyle( block, { wp, tag }, isGuarded, warn ) {
	const { name, attributes } = block;
	const { align, layout, style = {} } = attributes;
	const { getBlockType, getSaveContent } = wp.blocks;
	const { supports = {}, attributes: known } = getBlockType( name );
	if ( align && align !== 'none' && Array.isArray( supports.align ) && ! supports.align.includes( align ) ) {
		warn( block, `ignores "align":"${ align }". For text use "style":{"typography":{"textAlign":"${ align }"}}.` );
	}
	if ( layout?.type === 'grid' && layout.columnCount > 1 && ! layout.minimumColumnWidth && ! style[ '@mobile' ]?.layout ) {
		warn( block, `keeps ${ layout.columnCount } columns on phones. Add "minimumColumnWidth":"260px" next to "columnCount".` );
	}
	const modifiers = Object.keys( style ).filter( ( key ) => /^[@:]/.test( key ) ); // "@mobile", ":hover" and the like.
	if ( modifiers.some( ( key ) => key.startsWith( ':' ) ) && ! /^core\/(button|navigation-link)$/.test( name ) ) {
		warn( block, 'has hover or focus styles, which only work on core/button.' );
	}
	if ( tag.startsWith( '7.1' ) ) {
		if ( modifiers.some( ( key ) => style[ key ].css ) ) warn( block, `has "css" inside ${ modifiers.join( ' and ' ) }, which works from WordPress 7.2 on. Use settings there, such as "typography".` );
		if ( name === 'core/list-item' && modifiers.length ) warn( block, `has ${ modifiers.join( ' and ' ) }, which works from WordPress 7.2 on. Set it on the core/list.` );
	}

	const isSupported = ( [ group, feature ] ) => {
		const support = supports[ group ];
		if ( ! feature || typeof support !== 'object' ) return support;
		return group === 'color' && /^(text|background)$/.test( feature ) ? support[ feature ] !== false : support[ feature ];
	};
	const inlineStyles = ( settings ) => String( getSaveContent( name, { ...attributes, style: settings }, [] ).match( /style="[^"]*"/g ) );
	const isPrinted = ( path ) => inlineStyles( style ) !== inlineStyles( without( style, path ) );
	const properties = [
		...Object.values( wp.blocks.__EXPERIMENTAL_STYLE_PROPERTY ).filter( ( { value } ) => value[ 0 ] !== 'elements' ),
		{ value: [ 'spacing', 'blockGap' ], support: [ 'spacing', 'blockGap' ] },
		{ value: [ 'position', 'type' ], support: [ 'position', 'sticky' ] },
		{ value: [ 'color', 'duotone' ], support: [ 'filter', 'duotone' ] },
	];
	const instead = {
		blockGap: 'Set margins on the blocks inside.',
		text: name === 'core/separator' && 'A line takes its colour from "color":{"background":"…"}.',
		duotone: 'Use core/image or core/cover.',
		textAlign: known.textAlign && 'This block takes "textAlign" directly, without "style".',
	};
	for ( const { value, support } of properties ) {
		const isSet = value.reduce( ( part, key ) => part?.[ key ], style ) !== undefined;
		if ( isSet && ! isSupported( support ) && ! isPrinted( value ) ) {
			warn( block, `ignores style.${ value.join( '.' ) } in WordPress ${ tag }. ${ instead[ value.at( -1 ) ] || 'Put it on a core/group around the block.' }` );
		}
	}
	if ( style.elements && supports.color?.__experimentalSkipSerialization === true && ! isGuarded ) {
		warn( block, `ignores style.elements in WordPress ${ tag }. Put it on a core/group around the block.` );
	}
}

function lintTabs( tabs, error ) {
	const find = ( name ) => tabs.innerBlocks.find( ( block ) => block.name === name );
	const buttons = find( 'core/tab-list' )?.attributes.tabs ?? [];
	const panels = ( find( 'core/tab-panels' )?.innerBlocks ?? [] ).map( ( panel ) => panel.attributes );
	const [ shown, expected ] = [ buttons, panels ].map( ( list ) => list.map( ( { label } ) => String( label ?? '' ).trim() ) );
	if ( expected.length !== shown.length || expected.some( ( label, index ) => ! label || label !== shown[ index ] ) ) {
		error(
			tabs,
			`has the buttons [${ shown.join( ', ' ) }] but the panels [${ expected.join( ', ' ) }], so visitors cannot open the content. Give core/tab-list one ` +
				'<button type="button" role="tab">Label</button> per panel, with the same text as the "label" setting of that panel.'
		);
	}
}

function lintCustomHtml( block, window, warn, adminOnly ) {
	const own = ( block.innerContent ?? [] ).filter( Boolean ).join( '' );
	const root = new window.DOMParser().parseFromString( own, 'text/html' );
	const stripped = root.querySelectorAll( STRIPPED_FOR_NON_ADMINS );
	if ( stripped.length ) adminOnly( block, `contains ${ tagsOf( stripped ) }` );
	const replaceable = root.querySelectorAll( HAS_NATIVE_BLOCK );
	if ( replaceable.length ) {
		warn( block, `holds ${ tagsOf( replaceable ) } itself. Use native blocks for these (they can sit inside Custom HTML), so the text stays editable and images load fast.` );
	}
	const css = [ ...root.querySelectorAll( 'style' ) ].map( ( element ) => element.textContent ).join( '\n' ).replace( /\/\*[^]*?\*\//g, '' );
	const selectors = [ ...css.matchAll( /(?:^|[{};])\s*([^{};@]+)\{/g ) ].flatMap( ( match ) => match[ 1 ].split( ',' ) ).map( ( text ) => text.trim() );
	const loose = [ ...new Set( selectors.filter( ( selector ) => selector && ! /^([.#[&]|from$|to$|[\d.]+%$)/.test( selector ) ) ) ];
	if ( loose.length ) {
		warn( block, `restyles the whole page and the editor through "${ loose.slice( 0, 5 ).join( '", "' ) }". Start every selector with the section's own class.` );
	}
}

function lintImage( { name, attributes, innerBlocks, line }, { error, warn, found } ) {
	const [ url, alt, id ] = [ 'url', 'alt', 'id' ].map( ( key ) => attributes[ PICTURE[ name ][ key ] ] );
	const slot = attributes.metadata?.name;
	if ( name === 'core/cover' && attributes.dimRatio === 100 && ! isSeeThrough( attributes ) ) {
		if ( url ) warn( { name, line }, 'hides its picture behind the colour. Write in "dimRatio" how strongly the design covers the picture, such as 60.' );
		else if ( slotOf( { attributes } ) && innerBlocks.length ) warn( { name, line }, 'gets a "dimRatio" of 50 from WordPress as soon as its picture is chosen, which can be too little for the text. Write how strongly the design covers the picture, such as 80.' );
	}
	if ( ! url ) {
		if ( name === 'core/cover' && ! slot ) return; // A cover can be just a colour.
		if ( ! slot ) warn( { name, line }, 'has no image. Name the slot with "metadata":{"name":"Upload: file-name.jpg"} so that the editor shows which file belongs there.' );
		found.uploads.push( { line, text: slot ?? 'unnamed slot' } );
		return;
	}
	if ( isPlaceholder( url ) ) error( { name, line }, `shows ${ url }, a placeholder. Leave the address out and name the slot after the picture that belongs there.` );
	else if ( needsUpload( { name, attributes } ) ) found.downloads.push( { line, text: url.slice( 0, 100 ) } );
	else if ( isImportable( url ) && ! id ) found.imports.push( { line, text: url } );
	else if ( isInLibrary( url ) && ! id ) warn( { name, line }, 'comes from the media library, but the ID is missing, so phones load the full size. Run again with --site and the address of the site.' );
	if ( ! alt && ! attributes.isDecorative && name !== 'core/cover' ) {
		warn( { name, line }, 'has no alt text. Say what the image tells the reader, or set "isDecorative":true if it adds nothing.' );
	}
}

// Rules that need the finished page rather than single blocks.
function lintDocument( output, source, window, { errorAt, warnAt, isHandled } ) {
	const root = new window.DOMParser().parseFromString( output, 'text/html' );
	root.querySelectorAll( '[aria-hidden="true"]' ).forEach( ( element ) => element.remove() );
	const lineOf = ( ...needles ) => {
		const index = needles.map( ( needle ) => source.indexOf( needle ) ).find( ( position ) => position >= 0 );
		return index === undefined ? 0 : source.slice( 0, index ).split( '\n' ).length;
	};

	let level = 1; // The theme prints the post title as the page's h1.
	for ( const heading of root.querySelectorAll( 'h1, h2, h3, h4, h5, h6' ) ) {
		const next = Number( heading.localName[ 1 ] );
		const text = heading.textContent.trim().slice( 0, 50 );
		const line = lineOf( `${ heading.innerHTML }</h`, text );
		if ( ! text ) warnAt( line, `Empty <h${ next }>. Remove it.` );
		else if ( next === 1 ) warnAt( line, `"${ text }" is an h1, but the theme already prints the post title as h1. Move it to the title, or use h2.` );
		else if ( next > level + 1 ) warnAt( line, `"${ text }" jumps from h${ level } to h${ next }. Use h${ level + 1 } and set the size with a font size.` );
		level = next;
	}

	const ids = [ ...root.querySelectorAll( '[id]' ) ].map( ( element ) => element.id );
	for ( const id of new Set( ids.filter( ( value, index ) => ids.indexOf( value ) !== index ) ) ) {
		errorAt( lineOf( `"${ id }"` ), `The anchor "${ id }" is used more than once, so links to it go to the wrong place.` );
	}

	for ( const link of root.querySelectorAll( 'a' ) ) {
		const href = ( link.getAttribute( 'href' ) ?? '' ).trim();
		const text = link.textContent.trim().slice( 0, 40 );
		const line = lineOf( `href="${ href }"`, text );
		if ( ! href || href === '#' ) warnAt( line, `The link "${ text }" goes nowhere. Use the real address, or tell the user it is missing.` );
		else if ( href.startsWith( '#' ) && ! ids.includes( href.slice( 1 ) ) ) warnAt( line, `The link "${ text }" points to ${ href }, but nothing has that anchor.` );
		else if ( ! /^(#|\/|https?:|mailto:|tel:|sms:)/i.test( href ) ) warnAt( line, `The link "${ text }" uses "${ href }", which breaks in WordPress. Use the full address.` );
	}

	const media = [ ...root.querySelectorAll( '[src], [poster]' ) ].flatMap( ( element ) => [ element.getAttribute( 'src' ), element.getAttribute( 'poster' ) ] );
	const backgrounds = [ ...output.matchAll( /"backgroundImage":\{"url":"([^"]+)"/g ) ].map( ( match ) => match[ 1 ] );
	for ( const address of [ ...media, ...backgrounds ].filter( ( value ) => value && ! WEB_ADDRESS.test( value ) && ! isHandled( value ) ) ) {
		errorAt( lineOf( address ), `"${ address.slice( 0, 60 ) }" is not a web address, so it would be broken in WordPress. Leave the file out and name an empty slot for it.` );
	}

	const unsafe = output.match( /style="[^"]*\b(oklch|oklab|lch|lab|hwb|color-mix|color)\(/ );
	if ( unsafe ) warnAt( 0, `${ unsafe[ 1 ] }() in an inline style is removed when a non-administrator saves the post. Use a hex colour.` );

	const textOf = ( { without, only } ) => {
		const copy = root.body.cloneNode( true );
		copy.querySelectorAll( `${ without }, br, wbr` ).forEach( ( element ) => element.replaceWith( ' ' ) );
		return only ? [ ...copy.querySelectorAll( only ) ].map( ( element ) => element.textContent ).join( '\n' ) : copy.textContent;
	};
	for ( const [ filler ] of textOf( { without: 'pre, code, script, style' } ).matchAll( /lorem ipsum|\bTODO\b|\{\{[^}]*\}\}/gi ) ) {
		warnAt( lineOf( filler ), `Placeholder text "${ filler }" is still in the content.` );
	}
	// What fits on one line at 360px: 30 letters of text, 23 of inline code, which is wider. Only alphabets that put spaces
	// between words. Code blocks and tables scroll, and an embed shows a player.
	const without = 'pre, table, math, script, style, .wp-block-embed';
	const words = [
		...textOf( { without: `${ without }, code` } ).matchAll( /[!-,.-~\u00a1-\u00ac\u00ae-\u052f]{31,}/g ),
		...textOf( { without, only: 'code' } ).matchAll( /[!-,.-~\u00a1-\u00ac\u00ae-\u052f]{24,}/g ),
	];
	for ( const word of new Set( words.map( ( [ match ] ) => match ) ) ) {
		warnAt( lineOf( word ), `"${ word }" is too long for a small phone. Put <wbr> where it may break, such as after a slash, or use words as the link text.` );
	}
}

/**
 * Runs every rule.
 *
 * @param {Array}  blocks Blocks from rebuild(), each with a `line`.
 * @param {Object} editor The result of loadEditor(), plus `source` and `output` markup.
 * @return {Object} Lists of { line, text }: errors, warnings, external, imports, downloads, uploads, adminOnly, scripts.
 */
export function lint( blocks, editor ) {
	const { wp, window, icons, tag, source, output } = editor;
	const found = { errors: [], warnings: [], external: [], imports: [], downloads: [], uploads: [], adminOnly: [], scripts: [] };
	const add = ( kind ) => ( { name, line }, text ) => found[ kind ].push( { line, text: `${ name } ${ text }` } );
	const [ error, warn, external, adminOnly ] = [ 'errors', 'warnings', 'external', 'adminOnly' ].map( add );
	const services = wp.blocks.getBlockVariations( 'core/social-link' ).map( ( { name } ) => name );

	for ( const { block, parents } of walk( blocks ) ) {
		const { name, attributes, line } = block;
		if ( name === 'core/missing' ) {
			const original = attributes.originalName;
			if ( ! original ) {
				const text = attributes.originalUndelimitedContent.trim().slice( 0, 60 );
				found.errors.push( { line: line || source.slice( 0, source.indexOf( text ) ).split( '\n' ).length, text: `"${ text }" is not in a block, so it becomes a Classic block. Put it in native blocks or remove it.` } );
			} else if ( original.startsWith( 'core/' ) ) error( { name: original, line }, `does not exist in WordPress ${ tag }.` );
			else warn( { name: original, line }, 'only works while the plugin that provides it is active.' );
			continue;
		}
		const loose = attributes.className?.split( /\s+/ ).filter( ( token ) => ! token.startsWith( 'is-style-' ) && hasSettingFor( token, attributes ) !== undefined ) ?? [];
		if ( loose.length ) warn( block, `has the class "${ loose.join( ' ' ) }", which only a setting should write. Put that setting into the comment, or delete the class.` );
		lintStyle( block, editor, [ ...parents, block ].some( ( { attributes: { style } } ) => new RegExp( GUARD_PATTERN ).test( style?.css ) ), warn );
		lintWidth( block, parents, warn );
		lintLook( block, parents, wp.blocks, warn );
		if ( PICTURE[ name ] && attributes.backgroundType !== 'video' ) lintImage( block, { error, warn, found } );
		if ( /^core\/(accordion|tabs|playlist)$/.test( name ) ) found.scripts.push( { line, text: name } );
		if ( attributes.lightbox?.enabled ) found.scripts.push( { line, text: 'image lightbox' } );
		findExternal( block, editor ).forEach( ( text ) => external( block, text ) );
		if ( name === 'core/file' && /^(https?:)?\/\//.test( attributes.href ) ) warn( block, `offers ${ attributes.href } from another server. Leave the address out and name the block, such as "metadata":{"name":"Upload: price-list.pdf"}, so that the user uploads the file.` );
		if ( hasGuard( block ) ) adminOnly( block, 'has the CSS that keeps the look of the theme out' );
		else if ( attributes.style?.css && ! isAddedCss( attributes.style.css ) ) adminOnly( block, 'has additional CSS' );
		if ( tag.startsWith( '7.1' ) && attributes.style?.typography?.textShadow ) adminOnly( block, 'has a text shadow' );
		if ( name === 'core/html' ) lintCustomHtml( block, window, warn, adminOnly );
		if ( name === 'core/tabs' ) lintTabs( block, error );
		if ( name === 'core/table' && ! attributes.head?.length ) warn( block, 'has no header row. Put the column titles in <thead> with <th> cells.' );
		if ( name === 'core/table' && /(?<![\w-])width\s*:/.test( attributes.style?.css ) ) warn( block, 'sets widths with CSS, so on phones the text of a narrow column runs into the next one. Use "hasFixedLayout":false, which fits the columns to their content.' );
		if ( name === 'core/paragraph' && ! String( attributes.content ).trim() ) warn( block, 'is empty. Remove it; set spacing on the blocks around it.' );
		if ( name === 'core/video' && attributes.src && ! attributes.controls && ! attributes.autoplay ) warn( block, 'has no controls and does not start by itself, so nobody can play it. Set "controls":true.' );
		if ( name === 'core/icon' && ! icons.includes( String( attributes.icon ).replace( 'core/', '' ) ) ) error( block, `has no icon "${ attributes.icon }" in WordPress ${ tag }, so nothing would show.` );
		if ( name === 'core/social-link' && ! services.includes( attributes.service ) ) warn( block, `does not know the service "${ attributes.service }".` );
		if ( name === 'core/math' && ! String( attributes.mathML ).trim() ) error( block, 'has no MathML inside <math>, so nothing would show.' );
		if ( name === 'core/freeform' ) error( block, 'is the old Classic block. Use native blocks instead.' );
		if ( name === 'core/footnotes' ) error( block, 'loses its notes when pasted, because WordPress stores them outside the content. Write a "Notes" list with anchor links instead.' );
		if ( attributes.align && parents.at( -1 )?.name === 'core/html' ) warn( block, 'sits in Custom HTML, where wide and full width do nothing.' );
	}
	lintPage( blocks, warn );
	lintColours( blocks, warn );
	lintDocument( output, source, window, {
		errorAt: ( line, text ) => found.errors.push( { line, text } ),
		warnAt: ( line, text ) => found.warnings.push( { line, text } ),
		isHandled: ( address ) => found.downloads.some( ( { text } ) => address.startsWith( text ) ), // Pictures that --fix saves.
	} );
	return found;
}
