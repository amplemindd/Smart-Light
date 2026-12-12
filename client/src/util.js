import { useEffect, useRef, useState } from "react";

// Server ke time ke hisaab se chalne wali ghadi (har 250ms update)
export function useClock(data) {
  const offset = useRef(0);
  const [, tick] = useState(0);
  useEffect(() => { if (data) offset.current = data.now - Date.now(); }, [data]);
  useEffect(() => {
    const id = setInterval(() => tick((t) => t + 1), 250);
    return () => clearInterval(id);
  }, []);
  return () => Date.now() + offset.current;
}

export function ago(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 5) return "just now";
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}

const two = (n) => String(n).padStart(2, "0");

export function countdown(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${two(m)}:${two(s)}` : `${two(m)}:${two(s)}`;
}

// 3725 -> "1 h 2 min 5 s"
export function human(sec) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return [h && `${h} h`, m && `${m} min`, (s || (!h && !m)) && `${s} s`].filter(Boolean).join(" ");
}

export function clock12(t) {
  const [h, m, s = "00"] = t.split(":");
  const hh = Number(h);
  return `${((hh + 11) % 12) + 1}:${m}${s !== "00" ? ":" + s : ""} ${hh < 12 ? "AM" : "PM"}`;
}

export function greeting() {
  const h = new Date().getHours();
  return h < 5 ? "Good night" : h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : h < 21 ? "Good evening" : "Good night";
}
