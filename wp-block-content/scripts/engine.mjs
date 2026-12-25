/**
 * Loads the block editor code of an official WordPress release into Node.
 *
 * Block markup is valid only when it matches what WordPress's own save() functions write, so this runs
 * those functions instead of imitating them. About 5 MB of scripts and one npm package (jsdom, a DOM for
 * Node) are downloaded once into the user's cache folder. Nothing is installed in the project.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';

// The checksum covers every downloaded file. For a newer release, change the tag, run the check once,
// and copy the checksum from the error message after confirming the tag is the right one.
export const RELEASES = {
	7.1: { tag: '7.1.5', sha256: 'cc4e90064f8efbcb9907f4e48b15f2949f73f9b6095d375ad28c250ad6bcdf8b' },
	7.2: { tag: '7.2', sha256: 'c7f2b50dce888a49cb1f888881789e1376066d6d865df979309857f2d201aaff' },
};

const MIRRORS = [
	( tag, file ) => `https://raw.githubusercontent.com/WordPress/WordPress/${ tag }/wp-includes/${ file }`,
	( tag, file ) => `https://core.svn.wordpress.org/tags/${ tag }/wp-includes/${ file }`,
];

const JSDOM = '26.1.0'; // Runs on Node 18 and later.
const NPM_BEFORE = '2026-12-01'; // Pins jsdom's own dependencies to what existed on this date.

function cacheFolder() {
	const wanted = path.join( process.env.XDG_CACHE_HOME || path.join( os.homedir(), '.cache' ), 'wp-block-content' );
	try {
		fs.mkdirSync( wanted, { recursive: true } );
		fs.accessSync( wanted, fs.constants.W_OK );
		return wanted;
	} catch {
		const fallback = path.join( os.tmpdir(), 'wp-block-content' );
		fs.mkdirSync( fallback, { recursive: true } );
		return fallback;
	}
}

// Writes to a temporary name first, so parallel runs never see a half-written cache.
function publish( target, write ) {
	const temporary = `${ target }.${ process.pid }.tmp`;
	write( temporary );
	try {
		fs.renameSync( temporary, target );
	} catch ( error ) {
		if ( ! fs.existsSync( target ) ) throw error;
		fs.rmSync( temporary, { recursive: true, force: true } );
	}
}

async function fetchFile( tag, file ) {
	let problem;
	for ( const url of MIRRORS ) {
		try {
			const response = await fetch( url( tag, file ), { signal: AbortSignal.timeout( 60000 ) } );
			if ( response.ok ) return await response.text();
			problem = `HTTP ${ response.status }`;
		} catch ( error ) {
			problem = error.message;
		}
	}
	throw new Error( `Could not download ${ file } of WordPress ${ tag }: ${ problem }` );
}

// WordPress lists each script's dependencies in this PHP file; follow them to get the load order.
async function downloadRelease( tag ) {
	const manifest = await fetchFile( tag, 'assets/script-loader-packages.php' );
	const needs = { react: [ 'wp-polyfill' ], 'react-dom': [ 'react' ], 'react-jsx-runtime': [ 'react' ], moment: [], 'wp-polyfill': [] };
	for ( const [ , name, list ] of manifest.matchAll( /'([\w-]+)\.js' => array\(\s*'dependencies' => array\(([^)]*)\)/g ) ) {
		needs[ `wp-${ name }` ] = [ ...list.matchAll( /'([^']+)'/g ) ].map( ( match ) => match[ 1 ] );
	}
	const vendor = new Set( [ 'react', 'react-dom', 'react-jsx-runtime', 'moment', 'wp-polyfill' ] );
	const order = [];
	const add = ( handle ) => {
		if ( order.includes( handle ) ) return;
		( needs[ handle ] ?? [] ).forEach( add );
		order.push( handle );
	};
	add( 'wp-block-library' );
	add( 'wp-format-library' );
	const scripts = await Promise.all(
		order.map( ( handle ) =>
			fetchFile( tag, vendor.has( handle ) ? `js/dist/vendor/${ handle }.min.js` : `js/dist/${ handle.slice( 3 ) }.min.js` )
		)
	);
	const icons = await fetchFile( tag, 'assets/icon-library-manifest.php' );
	return JSON.stringify( {
		scripts: order.map( ( handle, index ) => [ handle, scripts[ index ] ] ),
		icons: [ ...icons.matchAll( /^\t'([a-z0-9-]+)'\s*=> array/gm ) ].map( ( match ) => match[ 1 ] ),
	} );
}

async function getRelease( { tag, sha256 }, cache ) {
	const file = path.join( cache, `wordpress-${ tag }.json` );
	const digest = ( text ) => createHash( 'sha256' ).update( text ).digest( 'hex' );
	if ( fs.existsSync( file ) ) {
		const text = fs.readFileSync( file, 'utf8' );
		if ( digest( text ) === sha256 ) return JSON.parse( text );
	}
	const text = await downloadRelease( tag );
	if ( digest( text ) !== sha256 ) {
		throw new Error( `WordPress ${ tag } does not match the expected checksum. Got ${ digest( text ) }.` );
	}
	publish( file, ( temporary ) => fs.writeFileSync( temporary, text ) );
	return JSON.parse( text );
}

function getJsdom( cache ) {
	const folder = path.join( cache, `jsdom-${ JSDOM }` );
	if ( ! fs.existsSync( path.join( folder, 'node_modules/jsdom' ) ) ) {
		publish( folder, ( temporary ) => {
			fs.mkdirSync( temporary, { recursive: true } );
			fs.writeFileSync( path.join( temporary, 'package.json' ), '{"private":true}' );
			const options = { cwd: temporary, stdio: [ 'ignore', 'ignore', 'inherit' ], shell: process.platform === 'win32' };
			const flags = [ '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error', `--before=${ NPM_BEFORE }` ];
			execFileSync( 'npm', [ 'install', `jsdom@${ JSDOM }`, ...flags ], options );
		} );
	}
	return createRequire( path.join( folder, 'package.json' ) )( 'jsdom' );
}

/**
 * Starts the block editor code of the given WordPress version.
 *
 * @param {string} version '7.1' or '7.2'.
 * @return {Promise<{wp: Object, window: Object, icons: string[], tag: string}>} WordPress's own `wp` object and its DOM.
 */
export async function loadEditor( version ) {
	const cache = cacheFolder();
	const release = RELEASES[ version ];
	const { scripts, icons } = await getRelease( release, cache );
	const { JSDOM: Dom, VirtualConsole } = getJsdom( cache );
	const dom = new Dom( '<!doctype html><body></body>', {
		url: 'https://example.com/',
		runScripts: 'outside-only',
		pretendToBeVisual: true,
		virtualConsole: new VirtualConsole(), // Not connected, so editor logs stay out of the report.
	} );
	const { window } = dom;

	// Browser features that jsdom lacks and the editor looks for while it loads.
	const media = { matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} };
	window.matchMedia = () => media;
	window.CSS = { supports: () => true, escape: ( text ) => text };
	window.ResizeObserver = window.IntersectionObserver = class {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
	Object.assign( window, { TextEncoder, TextDecoder, structuredClone } );

	for ( const [ handle, source ] of scripts ) {
		new vm.Script( source, { filename: `${ handle }.js` } ).runInContext( dom.getInternalVMContext() );
	}
	const { wp } = window;
	wp.blockLibrary.registerCoreBlocks();

	// Paragraph's oldest format accepts any HTML, so WordPress "repairs" a mismatched paragraph into a <p>
	// inside a <p> and calls it valid. Without that format the mismatch is reported and repaired properly.
	const paragraph = wp.blocks.getBlockType( 'core/paragraph' );
	paragraph.deprecated = paragraph.deprecated.filter( ( old ) => old.attributes.content.selector );

	return { wp, window, icons, tag: release.tag };
}
