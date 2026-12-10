"use strict";

// .............................................................................
const GSUaudioNoteNames = GSUdeepFreeze( {
	do: [ "Do", "Do#", "Ré", "Ré#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si" ],
	c:  [ "C",  "C#",  "D",  "D#",  "E",  "F",  "F#",  "G",   "G#",   "A",  "A#",  "B" ],
} );
const GSUaudioHzToName = ( hz, doremi = "c" ) => {
	if ( GSUisNum( hz ) ) {
		const note = Math.round( 12 * Math.log2( hz / 440 ) + 57 );

		return `${ GSUaudioNoteNames[ doremi ][ note % 12 ] }${ note / 12 | 0 }`;
	}
	return null;
};

// .............................................................................
const GSUXtoHz_a = 128;
const GSUXtoHz_b = .945;
const GSUXtoHz_c = GSUXtoHz_a - GSUXtoHz_b;
/* eslint-enable */

function GSUXtoHz( x ) {
	return ( ( GSUXtoHz_a ** x ) - GSUXtoHz_b ) / GSUXtoHz_c;
	// return 2 ** ( x * 11 - 11 );
}
function GSUHztoX( x ) {
	return GSUmathLogN( GSUXtoHz_a, x * GSUXtoHz_c + GSUXtoHz_b );
	// return ( Math.log2( x ) + 11 ) / 11;
}

// .............................................................................
// "main.gain"
// "main.0_filter.gain"
function GSUaudioStringifyTarget( chanId, fxId, fxType, prop ) {
	return prop
		? `${ chanId }.${ fxId }_${ fxType }.${ prop }`
		: `${ chanId }.${ fxId }`;
}
function GSUaudioParseTarget( target ) {
	const arr = target.split( "." );
	const [ chan, fx, prop ] = arr;

	if ( arr.length === 3 ) {
		const [ fxId, fxType ] = fx.split( "_" );

		return {
			$channelId: chan,
			$effectId: fxId,
			$effectType: fxType,
			$prop: prop,
		};
	}
	return {
		$channelId: chan,
		$prop: fx,
	};
}

// .............................................................................
function GSUaudioDelayDuration( time, gain, target = .1 ) {
	return (
		gain <= 0 ? 0 :
		gain >= 1 ? Infinity :
		Math.ceil( Math.log( target ) / Math.log( gain ) ) * time
	);
}

// .............................................................................
function GSUformatWavetableName( synthId, oscId )    { return `custom.s${ synthId }.o${ oscId }`; }
function GSUformatWaveName( synthId, oscId, waveId ) { return `custom.s${ synthId }.o${ oscId }.${ waveId }`; }
function GSUisWavetableName( name ) { return GSUisStr( name ) && name.startsWith( "custom.s" ) && GSUcountChar( name, "." ) === 2; }
function GSUisWaveName( name )      { return GSUisStr( name ) && name.startsWith( "custom.s" ) && GSUcountChar( name, "." ) === 3; }

// .............................................................................
function GSUaudioParamCancel( aparam, when = 0 ) {
	aparam.cancelScheduledValues( when );
}
function GSUaudioParamSet( aparam, val, when = 0 ) {
	try {
		aparam.setValueAtTime( val, when );
	} catch ( err ) {
		GSUaudioParamError( "GSUaudioParamSet", err );
	}
}
function GSUaudioParamSetCurve( aparam, arr, when, dur ) {
	try {
		aparam.setValueCurveAtTime( arr, when, dur );
	} catch ( err ) {
		GSUaudioParamError( "GSUaudioParamSetCurve", err );
	}
}
function GSUaudioParamError( from, err ) {
	if ( __LOCALHOST__ ) {
		if ( err.message.includes( "overlaps" ) ) {
			const arr = err.message.split( ", " ).map( n => parseFloat( n ) );
			const [ , a, b, c, d ] = arr;

			console.warn( arr.length === 4
				? `${ from } [${ a }] overlaps [${ b } -> ${ c }]`
				: `${ from } [${ a } -> ${ b }] overlaps [${ c } -> ${ d }]` );
		} else {
			console.warn( from, err );
		}
	} else {
		console.warn( "overlap" );
	}
}

// .............................................................................
const GSUbpmRegex = /(^|[^a-z\d])((\d{2,3})[ _-]?bpm|bpm[ _-]?(\d{2,3}))([^a-z\d]|$)/ui;
const GSUhasBpmInName = s => GSUbpmRegex.test( s );
const GSUgetBpmFromName = s => {
	const reg = GSUbpmRegex.exec( s );

	return +( reg?.[ 3 ] || reg?.[ 4 ] || 0 );
};

// .............................................................................
function GSUpanningMerge_LR( l, r ) {
	return (
		l > r ? -1 + r / l :
		l < r ?  1 - l / r : 0
	);
}
function GSUpanningSplit_LR( pan ) {
	return (
		pan < 0 ? [ 1, 1 + pan ] :
		pan > 0 ? [ 1 - pan, 1 ] : [ 1, 1 ]
	);
}
function GSUpanningMerge( ...pans ) {
	const lr = pans.map( GSUpanningSplit_LR )
		.reduce( ( ret, lr ) => {
			ret[ 0 ] *= lr[ 0 ];
			ret[ 1 ] *= lr[ 1 ];
			return ret;
		}, [ 1, 1 ] );

	return GSUpanningMerge_LR( ...lr );
}
