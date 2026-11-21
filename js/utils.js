/* ========================================
   UTILS.JS — Utility functions
   ======================================== */

const Utils = (() => {
    'use strict';

    const $ = (selector, context = document) => context.querySelector(selector);
    const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));

    const formatTime = (seconds) => {
        const value = Number(seconds);
        if (!Number.isFinite(value) || value < 0) return '0:00';
        const m = Math.floor(value / 60);
        const s = Math.floor(value % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    const parseDate = (value) => {
        if (value instanceof Date) return value;
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
            return new Date(`${value}T00:00:00`);
        }
        return new Date(value);
    };

    const formatDate = (date) => {
        const d = parseDate(date);
        if (Number.isNaN(d.getTime())) return '';
        return d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
    };

    const getTimeUntil = (targetDate) => {
        const now = Date.now();
        const target = new Date(targetDate).getTime();
        const diff = target - now;
        if (diff <= 0) return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
        return {
            days: Math.floor(diff / 86400000),
            hours: Math.floor((diff % 86400000) / 3600000),
            minutes: Math.floor((diff % 3600000) / 60000),
            seconds: Math.floor((diff % 60000) / 1000),
            expired: false
        };
    };

    const random = (min, max) => Math.random() * (max - min) + min;
    const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
    const pickRandom = (arr) => arr[randomInt(0, arr.length - 1)];

    const escapeHtml = (text) => {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    };

    const observeElements = (selector, callback, options = {}) => {
        const defaultOptions = { root: null, rootMargin: '60px', threshold: 0.1 };
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    callback(entry.target);
                    observer.unobserve(entry.target);
                }
            });
        }, { ...defaultOptions, ...options });
        $$(selector).forEach(el => observer.observe(el));
        return observer;
    };

    const storage = {
        get: (key, defaultValue = null) => {
            try { const item = localStorage.getItem(key); return item ? JSON.parse(item) : defaultValue; }
            catch { return defaultValue; }
        },
        set: (key, value) => {
            try { localStorage.setItem(key, JSON.stringify(value)); return true; }
            catch { return false; }
        },
        remove: (key) => { try { localStorage.removeItem(key); return true; } catch { return false; } }
    };

    return { $, $$, formatTime, formatDate, getTimeUntil, random, randomInt, pickRandom, escapeHtml, observeElements, storage };
})();

window.Utils = Utils;