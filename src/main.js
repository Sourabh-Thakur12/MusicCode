// console.log("JS Loaded", document.getElementById("playButton"));
console.log("before button click " + Tone.context.state);
import * as Tone from 'tone';

document.addEventListener("DOMContentLoaded", () => {
    const canvas = document.getElementById("visualizer");
    const ctx = canvas.getContext("2d");
    const playButton = document.getElementById("playButton");
    const stopButton = document.getElementById("stopButton");

    playButton?.addEventListener("click", async () => {
        console.log("CLICKED");

        await Tone.start();
        console.log("Tone.start() done");
        var context = new Tone.getContext();

        await context.rawContext.resume();
        console.log("after button click " + Tone.context.state);
        console.log("AudioContext fully unlocked!");

        console.log("Starting scheduling...");

        const t = Tone.getTransport();

        // Analyser for visualization
        const master = new Tone.Gain().toDestination();
        const analyser = new Tone.Analyser("waveform", 512);
        master.connect(analyser);

        // Synth + Reverb
        const strings = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "triangle" },
            envelope: { attack: 0.3, release: 2 },
        }).connect(master);

        const cello = new Tone.PolySynth(Tone.Synth, {
            oscillator: { type: "sine" },
            envelope: { attack: 0.5, release: 1.5 },
        });

        const celloFilter = new Tone.Filter(800, "lowpass").toDestination();
        cello.chain(celloFilter, master);

        const snare = new Tone.Player({
            url: "https://tonejs.github.io/audio/drum-samples/CR78/snare.mp3",  //cr789 sample
            // url: "/samples/TR707_Snare_1.wav",  //tr707 sample
        });

        const snareFilter = new Tone.Filter(400, "lowpass");
        snare.chain(snareFilter, master);


        // Viva La Vida–like intro progression
        Tone.getTransport().cancel();
        Tone.getTransport().bpm.value = 100;
        const chords = [
            ["Db2", "Db5"],
            ["Eb2", "Eb5"],
            ["Ab2", "Eb5"],
            ["F2", "C5", "F5"],
        ];

        chords.forEach((notes, i) => {
            Tone.getTransport().scheduleOnce((time) => {
                strings.triggerAttackRelease(notes, "2n", time);
            }, `${i}m`);
        });

        const celloPatterns = [
            ["F5", "Ab5", "Db6"],                 // ×4
            ["Eb5", "Ab5", "Bb5", "Db6", "Eb6"],  // ×4
            ["C5", "Eb5", "Ab5"],                 // ×4
            ["Db4", "C5", "F5"]                   // ×4
        ];
        let step = 0;

        t.scheduleRepeat((time) => {
            const group = Math.floor(step / 4);
            const notes = celloPatterns[group];

            celloFilter.frequency.setValueAtTime(800, time);
            cello.triggerAttackRelease(notes, "4n", time);

            step = (step + 1) % 16;
        }, "4n", "0m");

        Tone.getTransport().scheduleRepeat((time) => {
            snare.start(time);
            snare.start(time + Tone.Time("4n"));
            snare.start(time + Tone.Time("2n"));
        }, "1m", 0);


        // Start getTransport()
        if (Tone.getTransport().state !== "started") Tone.getTransport().start("+0.1");

        // ---- Visualization (now inside the same scope) ----
        function draw() {
            requestAnimationFrame(draw);
            const values = analyser.getValue(); // Float32Array [-1, 1]
            const w = canvas.width, h = canvas.height;

            ctx.fillStyle = "#111";
            ctx.fillRect(0, 0, w, h);

            ctx.beginPath();
            ctx.lineWidth = 2;
            ctx.strokeStyle = "#00e0c2";
            const step = w / values.length;
            for (let i = 0; i < values.length; i++) {
                const x = i * step;
                const y = (0.5 - values[i] / 2) * h;
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.stroke();
        }

        draw();
    });



    stopButton?.addEventListener("click", async () => {
        Tone.getTransport().stop();
        Tone.getTransport().cancel();
        Tone.getTransport().position = 0;

        console.log("Tone js Stopped Sucessfully");
    });
});



