"use strict";

/**
 * ============================================================================
 * 3. SYNTHÉTISEUR MUSICAL CHIPTUNE & BRUITAGES (WEB AUDIO API)
 * ============================================================================
 */
const SOUND_KEY = 'chocobo_odyssey_son';
function soundPrefs() {
    try { return JSON.parse(localStorage.getItem(SOUND_KEY)) || {}; } catch (e) { return {}; }
}

class ChiptuneSynth {
    constructor() {
        const prefs = soundPrefs();
        this.ctx = null;
        this.muted = prefs.muted === true;
        this.master = Number.isFinite(prefs.master) ? Math.max(0, Math.min(1, prefs.master)) : 0.55;
        this.musicVol = 0.8; // set by the Pause menu
        this.sfxVol = 0.8;
        this.unlocked = false; // browsers allow sound only after a first gesture
        this.track = null;
        this.timer = null;
        this.step = 0;

        this.songs = {
            worldmap: {
                tempo: 155,
                lead: [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33, 523.25, 587.33, 659.25, 783.99, 659.25, 0, 523.25, 0],
                bass: [130.81, 0, 196.00, 0, 174.61, 0, 196.00, 0, 130.81, 0, 164.81, 0, 196.00, 0, 196.00, 0]
            },
            stable: {
                tempo: 185,
                lead: [392.00, 493.88, 587.33, 659.25, 587.33, 493.88, 440.00, 0, 392.00, 440.00, 493.88, 587.33, 493.88, 0, 392.00, 0],
                bass: [196.00, 0, 146.83, 0, 164.81, 0, 146.83, 0, 196.00, 0, 146.83, 0, 196.00, 0, 196.00, 0]
            },
            dig: {
                tempo: 135,
                lead: [440, 0, 523.25, 587.33, 659.25, 0, 523.25, 440, 392, 440, 523.25, 0, 587.33, 659.25, 783.99, 0],
                bass: [110, 164.81, 110, 164.81, 130.81, 196, 130.81, 196, 98, 146.83, 98, 146.83, 130.81, 196, 146.83, 0]
            },
            race: {
                tempo: 112,
                lead: [587.33, 587.33, 739.99, 880, 739.99, 880, 1174.66, 0, 987.77, 880, 739.99, 659.25, 739.99, 880, 587.33, 0],
                bass: [146.83, 146.83, 220, 220, 146.83, 146.83, 220, 220, 196, 196, 220, 220, 146.83, 220, 146.83, 0]
            },
            dungeon: {
                tempo: 195,
                lead: [293.66, 329.63, 349.23, 440.00, 493.88, 440.00, 349.23, 329.63, 261.63, 293.66, 349.23, 329.63, 293.66, 0, 220.00, 0],
                bass: [146.83, 0, 146.83, 220.00, 130.81, 0, 146.83, 0, 110.00, 0, 130.81, 0, 146.83, 0, 146.83, 0]
            },
            party: {
                tempo: 145,
                lead: [523.25, 659.25, 783.99, 1046.50, 880.00, 783.99, 659.25, 783.99, 587.33, 698.46, 880.00, 987.77, 1046.50, 0, 783.99, 0],
                bass: [130.81, 196.00, 164.81, 196.00, 174.61, 220.00, 130.81, 196.00, 146.83, 196.00, 196.00, 246.94, 130.81, 0, 196.00, 0]
            }
        };
    }

    init() {
        if (!this.unlocked) return;
        if (!this.ctx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            this.ctx = new AC();
        }
        if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume().catch(() => {});
    }

    store() {
        try { localStorage.setItem(SOUND_KEY, JSON.stringify({ muted: this.muted, master: this.master })); } catch (e) { /* private mode */ }
    }

    setMuted(muted) {
        this.muted = muted;
        this.store();
        if (muted) this.stopSong();
        else {
            this.unlocked = true;
            this.playSong(this.track || 'worldmap');
            this.sfxKweh(2);
        }
        this.updateButton();
    }

    toggleMute() { this.setMuted(!this.muted); }

    updateButton() {
        const btn = document.getElementById('btn-mute');
        btn.textContent = this.muted ? '🔇' : '🔊';
        btn.classList.toggle('btn-active', !this.muted);
        document.getElementById('volume-slider').value = Math.round(this.master * 100);
    }

    setVolume(val) {
        this.master = Math.max(0, Math.min(1, val / 100));
        this.store();
    }

    level(kind) { return this.master * (kind === 'music' ? this.musicVol : this.sfxVol); }

    unlock() {
        if (this.unlocked) return;
        this.unlocked = true;
        if (!this.muted) this.playSong(this.track || 'worldmap');
    }

    /* Clean stop when the page is left. */
    shutdown() {
        this.stopSong();
        if (this.ctx) {
            const ctx = this.ctx;
            // socle.js resumes the contexts it had suspended when the page comes back: not this one.
            ctx.resume = () => Promise.resolve();
            ctx.close().catch(() => {});
            this.ctx = null;
        }
        this.unlocked = false;
    }

    playSong(name) {
        this.track = name;
        if (this.muted || !this.unlocked) return;
        this.init();
        this.stopSong();
        this.step = 0;
        const song = this.songs[name] || this.songs.worldmap;
        this.timer = setInterval(() => {
            // Nothing is queued while hidden, so nothing bursts out on return.
            if (this.muted || document.hidden || !this.ctx || this.ctx.state !== 'running') return;
            const f1 = song.lead[this.step % song.lead.length];
            const f2 = song.bass[this.step % song.bass.length];
            if (f1 > 0) this.tone(f1, 'square', 0.11, 0.08 * this.level('music'));
            if (f2 > 0) this.tone(f2, 'triangle', 0.14, 0.13 * this.level('music'));
            this.step++;
        }, song.tempo);
    }

    stopSong() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }

    tone(freq, type, dur, vol, slide = null) {
        if (this.muted || !this.ctx || document.hidden || !(vol > 0)) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        if (slide) osc.frequency.exponentialRampToValueAtTime(slide, now + dur);
        gain.gain.setValueAtTime(vol, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur);
    }

    sfxKweh(lvl = 1) {
        if (this.muted) return;
        this.init();
        const v = 0.18 * this.level('sfx');
        if (lvl === 1) this.tone(420, 'square', 0.14, v, 540);
        else if (lvl === 2) {
            this.tone(520, 'square', 0.10, v, 680);
            setTimeout(() => this.tone(620, 'square', 0.13, v, 780), 110);
        } else {
            this.tone(660, 'square', 0.09, v * 1.1, 880);
            setTimeout(() => this.tone(780, 'square', 0.09, v * 1.1, 990), 95);
            setTimeout(() => this.tone(880, 'square', 0.16, v * 1.2, 1180), 190);
        }
    }

    sfxDig()      { this.tone(180, 'triangle', 0.08, 0.2 * this.level('sfx'), 75); }
    sfxCoin()     { this.tone(987.77, 'sine', 0.08, 0.18 * this.level('sfx')); setTimeout(() => this.tone(1318.51, 'sine', 0.16, 0.18 * this.level('sfx')), 75); }
    sfxBalloon()  { this.tone(600, 'sine', 0.12, 0.2 * this.level('sfx'), 1200); }
    sfxHit()      { this.tone(160, 'sawtooth', 0.24, 0.22 * this.level('sfx'), 55); }
    sfxStep()     { this.tone(240, 'triangle', 0.04, 0.1 * this.level('sfx'), 190); }
    sfxDice()     { this.tone(440 + Math.random() * 350, 'square', 0.05, 0.12 * this.level('sfx')); }

    sfxFanfare() {
        if (this.muted) return;
        this.init();
        const notes = [523.25, 523.25, 523.25, 523.25, 415.30, 466.16, 523.25, 466.16, 523.25];
        const times = [0, 120, 240, 360, 520, 680, 840, 980, 1120];
        notes.forEach((n, i) => {
            setTimeout(() => this.tone(n, 'square', i === notes.length - 1 ? 0.45 : 0.11, 0.18 * this.level('sfx')), times[i]);
        });
    }
}

const audio = new ChiptuneSynth();
function toggleAudio() { audio.unlocked = true; audio.toggleMute(); }
function changeVolume(v) { audio.setVolume(v); }

['pointerdown', 'keydown', 'touchend'].forEach(type => window.addEventListener(type, e => { if (e.isTrusted) audio.unlock(); }, true));
