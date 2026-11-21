/* ========================================
   MUSIC-PLAYER.JS — Works freely on lock screen
   ======================================== */

const MusicPlayer = (() => {
    'use strict';

    const FALLBACK_TRACKS = [
        { title: 'ranjha vey', artist: 'song1', src: 'music/song1.mp3' },
        { title: 'amaro porano jaha chay', artist: 'song2', src: 'music/song2.mp3' },
        { title: 'akasheo olpo nil', artist: 'song3', src: 'music/song3.mp3' },
        { title: 'tapur tupur brishti nupur', artist: 'song4', src: 'music/song4.mp3' },
        { title: 'nil digonte', artist: 'song5', src: 'music/song5.mp3' },
        { title: 'Dil Ibaadat', artist: 'song6', src: 'music/song6.mp3' },
        { title: 'Khuda Janne', artist: 'song7', src: 'music/song7.mp3' },
        { title: 'Labon Ko', artist: 'song8', src: 'music/song8.mp3' },
        { title: 'Pal pal', artist: 'song9', src: 'music/song9.mp3' },
        { title: 'zara sa', artist: 'song10', src: 'music/song10.mp3' },
        { title: 'Tujhe Dekha', artist: 'song11', src: 'music/song11.mp3' },
        { title: 'barian', artist: 'song12', src: 'music/song12.mp3' },
        { title: 'bhalobasar Morsum', artist: 'song13', src: 'music/song13.mp3' }
    ];

    const state = {
        tracks: [],
        currentIndex: 0,
        isPlaying: false,
        playlistOpen: false,
        pendingSeek: null,
        loadErrors: 0
    };

    let elements = {};
    let audio = null;
    let dragging = false;
    let initialized = false;

    /* ---------- setup ---------- */

    const init = async () => {
        if (initialized) return;
        initialized = true;

        cacheElements();
        bindEvents();

        state.tracks = await loadTracks();
        renderPlaylist();
        loadTrack(0, true);
        updatePlayButton();

        console.log('🎵 MusicPlayer ready with', state.tracks.length, 'tracks');

        window.debugMusic = () => {
            console.log('🎵 === MUSIC DEBUG ===');
            console.log('Tracks:', state.tracks.length);
            console.log('Current:', state.tracks[state.currentIndex]);
            console.log('Playing:', state.isPlaying);
            console.log('Audio src:', audio?.src);
            console.log('Audio readyState:', audio?.readyState);
            console.log('Audio paused:', audio?.paused);
            console.log('Duration:', audio?.duration);
            console.log('Current time:', audio?.currentTime);
        };
    };

    const cacheElements = () => {
        elements = {
            player: document.getElementById('musicPlayer'),
            vinyl: document.getElementById('vinyl'),
            vinylArm: document.getElementById('vinylArm'),
            currentTrack: document.getElementById('currentTrack'),
            currentArtist: document.getElementById('currentArtist'),
            btnPrev: document.getElementById('btnPrev'),
            btnPlay: document.getElementById('btnPlay'),
            btnNext: document.getElementById('btnNext'),
            progress: document.getElementById('musicProgress'),
            progressBar: document.getElementById('progressBar'),
            progressFill: document.getElementById('progressFill'),
            currentTime: document.getElementById('currentTime'),
            totalTime: document.getElementById('totalTime'),
            playlistToggle: document.getElementById('playlistToggle'),
            playlist: document.getElementById('playlist'),
            playlistList: document.getElementById('playlistList'),
            audio: document.getElementById('audioPlayer')
        };
        audio = elements.audio;
    };

    const loadTracks = async () => {
        const clean = (list) => (Array.isArray(list) ? list : [])
            .filter(track => track && typeof track.src === 'string' && track.src.trim())
            .map(track => ({
                title: String(track.title || 'Untitled'),
                artist: prettyArtist(track.artist),
                src: track.src.trim()
            }));

        try {
            const response = await fetch('music/manifest.json', { cache: 'no-store' });
            if (response.ok) {
                const data = await response.json();
                const tracks = clean(data.tracks);
                if (tracks.length > 0) return tracks;
            }
        } catch (error) {
            console.warn('🎵 Could not read music/manifest.json — using built-in playlist.', error);
        }

        return clean(FALLBACK_TRACKS);
    };

    const prettyArtist = (artist) => {
        const value = String(artist || '').trim();
        if (!value || /^song\s*\d+$/i.test(value)) return 'For you 💖';
        return value;
    };

    /* ---------- track handling ---------- */

    const loadTrack = (index, resetErrors = false) => {
        if (!audio || state.tracks.length === 0) return;
        if (index < 0 || index >= state.tracks.length) return;

        if (resetErrors) state.loadErrors = 0;
        state.currentIndex = index;
        state.pendingSeek = null;

        const track = state.tracks[index];
        audio.src = track.src;
        audio.load();

        updateTrackInfo();
        updatePlaylistActive();
        setProgress(0);
        setTimeLabel(elements.currentTime, 0);
        setTimeLabel(elements.totalTime, 0);
    };

    const updateTrackInfo = () => {
        const track = state.tracks[state.currentIndex];
        if (!track) return;
        if (elements.currentTrack) elements.currentTrack.textContent = track.title;
        if (elements.currentArtist) elements.currentArtist.textContent = track.artist;
    };

    const play = async () => {
        if (!audio || state.tracks.length === 0) return;

        try {
            await audio.play();
            state.isPlaying = true;
            updatePlayButton();
            console.log('🎵 Playing:', state.tracks[state.currentIndex]?.title);
        } catch (error) {
            if (error.name === 'AbortError') return; // a new track was selected mid-request
            console.warn('⚠️ Playback was blocked:', error.message);
            console.log('💡 Press play directly — browsers require a user gesture.');
        }
    };

    const pause = () => {
        if (audio) audio.pause();
    };

    const togglePlay = () => {
        if (!audio) return;
        if (audio.paused) play();
        else pause();
    };

    const prevTrack = (resetErrors = true) => {
        if (state.tracks.length === 0) return;
        const wasPlaying = state.isPlaying || (audio && !audio.paused);
        const index = state.currentIndex > 0 ? state.currentIndex - 1 : state.tracks.length - 1;
        loadTrack(index, resetErrors);
        if (wasPlaying) play();
    };

    const nextTrack = (resetErrors = true) => {
        if (state.tracks.length === 0) return;
        const wasPlaying = state.isPlaying || (audio && !audio.paused);
        const index = state.currentIndex < state.tracks.length - 1 ? state.currentIndex + 1 : 0;
        loadTrack(index, resetErrors);
        if (wasPlaying) play();
    };

    /* ---------- progress / seeking ---------- */

    const setProgress = (percent) => {
        const value = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
        if (elements.progressFill) elements.progressFill.style.width = value + '%';
        if (elements.progress) {
            elements.progress.setAttribute('aria-valuenow', String(Math.round(value)));
            elements.progress.setAttribute('aria-valuetext', `${Math.round(value)}%`);
        }
    };

    const setTimeLabel = (element, seconds) => {
        if (element) element.textContent = Utils.formatTime(seconds);
    };

    const seekToPercent = (percent) => {
        if (!audio) return;
        const value = Math.max(0, Math.min(100, percent));

        if (!Number.isFinite(audio.duration) || audio.duration <= 0) {
            state.pendingSeek = value;
            setProgress(value);
            return;
        }

        const time = (value / 100) * audio.duration;
        audio.currentTime = time;
        setProgress(value);
        setTimeLabel(elements.currentTime, time);
    };

    const seekToTime = (seconds) => {
        if (!audio || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
        const time = Math.max(0, Math.min(audio.duration, seconds));
        audio.currentTime = time;
        setProgress((time / audio.duration) * 100);
        setTimeLabel(elements.currentTime, time);
    };

    const percentFromPointer = (event) => {
        const rect = (elements.progressBar || elements.progress).getBoundingClientRect();
        if (!rect.width) return 0;
        return ((event.clientX - rect.left) / rect.width) * 100;
    };

    const updateProgress = () => {
        if (!audio) return;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
            setProgress((audio.currentTime / audio.duration) * 100);
            setTimeLabel(elements.totalTime, audio.duration);
        }
        setTimeLabel(elements.currentTime, audio.currentTime);
    };

    /* ---------- playlist ---------- */

    const renderPlaylist = () => {
        if (!elements.playlistList) return;

        elements.playlistList.innerHTML = state.tracks.map((track, index) => `
            <li class="music-player__playlist-item" data-index="${index}" role="button" tabindex="0">
                <span class="music-player__playlist-track">${Utils.escapeHtml(track.title)}</span>
                <span class="music-player__playlist-artist">${Utils.escapeHtml(track.artist)}</span>
            </li>
        `).join('');

        updatePlaylistActive();
    };

    const selectTrack = (index) => {
        if (!Number.isInteger(index) || index < 0 || index >= state.tracks.length) return;
        const wasPlaying = state.isPlaying || (audio && !audio.paused);
        loadTrack(index, true);
        if (wasPlaying) play();
        togglePlaylist(false);
    };

    const updatePlaylistActive = () => {
        elements.playlistList?.querySelectorAll('.music-player__playlist-item').forEach((item, index) => {
            const active = index === state.currentIndex;
            item.classList.toggle('active', active);
            item.setAttribute('aria-current', active ? 'true' : 'false');
        });
    };

    const togglePlaylist = (force) => {
        state.playlistOpen = force === undefined ? !state.playlistOpen : Boolean(force);
        if (elements.playlist) elements.playlist.classList.toggle('open', state.playlistOpen);
        if (elements.playlistToggle) {
            elements.playlistToggle.style.transform = state.playlistOpen ? 'rotate(180deg)' : 'rotate(0deg)';
            elements.playlistToggle.setAttribute('aria-expanded', String(state.playlistOpen));
            elements.playlistToggle.setAttribute('aria-label', state.playlistOpen ? 'Hide playlist' : 'Show playlist');
        }
        if (state.playlistOpen) {
            elements.playlist?.querySelector('.music-player__playlist-item.active')
                ?.scrollIntoView({ block: 'nearest' });
        }
    };

    /* ---------- UI state ---------- */

    const updatePlayButton = () => {
        const playing = Boolean(audio && !audio.paused && state.isPlaying);
        if (elements.player) elements.player.classList.toggle('playing', playing);
        if (elements.btnPlay) elements.btnPlay.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    };

    const showMusicError = () => {
        if (elements.currentTrack) elements.currentTrack.textContent = 'Music unavailable';
        if (elements.currentArtist) elements.currentArtist.textContent = 'Check the /music folder';
        state.isPlaying = false;
        updatePlayButton();
    };

    /* ---------- events ---------- */

    const bindEvents = () => {
        elements.btnPlay?.addEventListener('click', togglePlay);
        elements.btnPrev?.addEventListener('click', () => prevTrack(true));
        elements.btnNext?.addEventListener('click', () => nextTrack(true));
        elements.playlistToggle?.addEventListener('click', () => togglePlaylist());

        if (elements.playlistList) {
            elements.playlistList.addEventListener('click', (event) => {
                const item = event.target.closest('.music-player__playlist-item');
                if (item) selectTrack(Number.parseInt(item.dataset.index, 10));
            });
            elements.playlistList.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                const item = event.target.closest('.music-player__playlist-item');
                if (!item) return;
                event.preventDefault();
                selectTrack(Number.parseInt(item.dataset.index, 10));
            });
        }

        // Progress bar: click, drag and keyboard seeking
        if (elements.progress) {
            elements.progress.addEventListener('pointerdown', (event) => {
                if (event.pointerType === 'mouse' && event.button !== 0) return;
                dragging = true;
                try { elements.progress.setPointerCapture(event.pointerId); } catch { /* ignore */ }
                seekToPercent(percentFromPointer(event));
                event.preventDefault();
            });

            elements.progress.addEventListener('pointermove', (event) => {
                if (!dragging) return;
                seekToPercent(percentFromPointer(event));
                event.preventDefault();
            });

            const endDrag = (event) => {
                if (!dragging) return;
                dragging = false;
                try { elements.progress.releasePointerCapture(event.pointerId); } catch { /* ignore */ }
            };
            elements.progress.addEventListener('pointerup', endDrag);
            elements.progress.addEventListener('pointercancel', endDrag);
            elements.progress.addEventListener('lostpointercapture', () => { dragging = false; });

            elements.progress.addEventListener('keydown', (event) => {
                const step = event.shiftKey ? 10 : 5;
                if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    event.stopPropagation();
                    seekToTime((audio?.currentTime || 0) + step);
                } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                    event.preventDefault();
                    event.stopPropagation();
                    seekToTime((audio?.currentTime || 0) - step);
                } else if (event.key === 'Home') {
                    event.preventDefault();
                    event.stopPropagation();
                    seekToTime(0);
                } else if (event.key === 'End') {
                    event.preventDefault();
                    event.stopPropagation();
                    seekToTime(audio?.duration || 0);
                }
            });
        }

        if (audio) {
            audio.addEventListener('loadedmetadata', () => {
                setTimeLabel(elements.totalTime, audio.duration);
                if (state.pendingSeek !== null) {
                    const pending = state.pendingSeek;
                    state.pendingSeek = null;
                    seekToPercent(pending);
                }
            });

            audio.addEventListener('durationchange', () => {
                if (Number.isFinite(audio.duration)) setTimeLabel(elements.totalTime, audio.duration);
            });

            audio.addEventListener('timeupdate', updateProgress);

            audio.addEventListener('play', () => {
                state.isPlaying = true;
                updatePlayButton();
            });

            audio.addEventListener('pause', () => {
                state.isPlaying = false;
                updatePlayButton();
            });

            audio.addEventListener('canplay', () => {
                state.loadErrors = 0;
            });

            audio.addEventListener('ended', () => nextTrack(false));

            audio.addEventListener('error', () => {
                const track = state.tracks[state.currentIndex];
                console.error('❌ Could not load:', track?.src, audio.error);
                state.loadErrors += 1;

                if (state.loadErrors >= state.tracks.length) {
                    showMusicError();
                    return;
                }
                nextTrack(false);
            });
        }

        // Page-level shortcuts. Ignore them while typing or using the lightbox.
        document.addEventListener('keydown', (event) => {
            if (event.defaultPrevented) return;
            const target = event.target;
            if (target instanceof Element && target.closest('input, textarea, select, button, [contenteditable="true"], [role="slider"]')) return;
            if (document.querySelector('.lightbox.open')) return;

            if (event.code === 'Space') {
                event.preventDefault();
                togglePlay();
            } else if (event.code === 'ArrowLeft') {
                prevTrack(true);
            } else if (event.code === 'ArrowRight') {
                nextTrack(true);
            }
        });
    };

    return {
        init,
        play,
        pause,
        togglePlay,
        prevTrack,
        nextTrack,
        loadTrack
    };
})();

window.MusicPlayer = MusicPlayer;

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => MusicPlayer.init());
} else {
    MusicPlayer.init();
}
