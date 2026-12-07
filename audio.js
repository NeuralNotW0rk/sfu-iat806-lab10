
class AudioEngine {
    constructor(baseGain, freqBase, freqMin, freqMax) {

        this.baseGain = baseGain;
        this.gain = 1.0;

        this.freqBase = freqBase;
        this.freqMin = freqMin;
        this.freqMax = freqMax;
        this.freqInputMin = freqMin;
        this.freqInputMax = freqMax;

        this.panMin = -1.0;
        this.panMax = 1.0;
        this.panInputMin = -1.0;
        this.panInputMax = 1.0;

        this.sampleRate = Tone.context.sampleRate;
        this.duration = 0.04; // 40 milliseconds
        this.totalSamples = Math.floor(this.sampleRate * this.duration);
        this.channelData = new Float32Array(this.totalSamples);

        // Force stereo output on Chrome
        Tone.context.destination.channelCount = 2;
        Tone.context.destination.channelCountMode = "explicit";
        Tone.context.destination.channelInterpretation = "speakers";

        // Pre-calculate grain sample
        for (let i = 0; i < this.totalSamples; i++) {
            const t = i / this.sampleRate;
            const env = 0.5 * (1 - Math.cos((2 * Math.PI * i) / this.totalSamples)); // Hann envelope
            this.channelData[i] = Math.sin(2 * Math.PI * this.freqBase * t) * env;
        }

        // Limiter to avoid clipping
        this.limiter = new Tone.Limiter(-3).toDestination();

        // Create buffer
        this.grainBuffer = Tone.ToneAudioBuffer.fromArray(this.channelData);
    }

    mapFrequency(inputMin, inputMax) {
        this.freqInputMin = inputMin;
        this.freqInputMax = inputMax;
    }

    mapPan(inputMin, inputMax) {
        this.panInputMin = inputMin;
        this.panInputMax = inputMax;
    }

    adaptGain(numObjects) {
        this.gain = this.baseGain * (1 / Math.sqrt(numObjects));
    }

    playGrain(freqInput, panInput) {
        let freq = map(freqInput, this.freqInputMin, this.freqInputMax, this.freqMin, this.freqMax);
        let pan = map(panInput, this.panInputMin, this.panInputMax, this.panMin, this.panMax);

        // Cancel if audio is not set up
        if (Tone.context.state !== "running" || !this.grainBuffer) return;

        // Create a buffer source 
        const source = new Tone.ToneBufferSource(this.grainBuffer);

        // Resample pitch relative to base
        source.playbackRate.value = Math.max(0.1, freq / this.freqBase);

        const dynamicGain = new Tone.Gain(this.gain);
        const panner = new Tone.Panner(constrain(pan, -1.0, 1.0));

        // Sound processing chain
        source.connect(dynamicGain);
        dynamicGain.connect(panner);
        panner.connect(this.limiter);

        // Cleanup hook
        source.onended = () => {
            source.dispose();
            dynamicGain.dispose();
            panner.dispose();
        };

        source.start();
    }
}
