"use client";
import { useMemo, useState, type FormEvent } from "react";
import { findPlace, places, type Place } from "@/lib/places";
import {
  AYANAMSHA_METADATA,
  utcFromZonedParts,
  type AyanamshaId,
} from "@/lib/jyotish";
import type { LabInput } from "@/lib/laboratory/storage";
import { PlaceSearch } from "@/components/app/PlaceSearch";
import Dialog from "./Dialog";
import styles from "./Laboratory.module.css";

function zonedFields(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  return Object.fromEntries(formatter.formatToParts(date).map((part) => [part.type, part.value]));
}

export default function InputDialog({
  input,
  onApply,
  onClose,
  learning = false,
}: {
  input: LabInput;
  onApply: (input: LabInput) => void;
  onClose: () => void;
  learning?: boolean;
}) {
  const initialPlace = learning
    ? places.find((item) => item.latitude === input.latitude && item.longitude === input.longitude)
    : findPlace("kolkata");
  const initialZone = learning ? initialPlace?.timeZone ?? "UTC" : "UTC";
  const initialParts = useMemo(() => zonedFields(new Date(input.date), initialZone), [input.date, initialZone]);
  const [date, setDate] = useState(`${initialParts.year}-${initialParts.month}-${initialParts.day}`),
    [time, setTime] = useState(`${initialParts.hour}:${initialParts.minute}:${initialParts.second}`),
    [zone, setZone] = useState(initialZone),
    [latitude, setLatitude] = useState(String(input.latitude)),
    [longitude, setLongitude] = useState(String(input.longitude)),
    [place, setPlace] = useState<Place | undefined>(initialPlace),
    [label, setLabel] = useState(input.place),
    [ayanamsha, setAyanamsha] = useState(input.ayanamsha),
    [error, setError] = useState(""),
    [placePending, setPlacePending] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    try {
      if (placePending) throw new Error("Choose a matching birthplace or enter coordinates in Chart settings.");
      const lat = Number(latitude),
        lon = Number(longitude);
      if (
        !latitude.trim() ||
        !longitude.trim() ||
        !Number.isFinite(lat) ||
        Math.abs(lat) > 90 ||
        !Number.isFinite(lon) ||
        Math.abs(lon) > 180
      )
        throw new Error(
          "Enter latitude from −90 to 90 and longitude from −180 to 180.",
        );
      const [year, month, day] = date.split("-").map(Number),
        [hour, minute, second = 0] = time.split(":").map(Number);
      if (
        !year ||
        !month ||
        !day ||
        !Number.isFinite(hour) ||
        !Number.isFinite(minute)
      )
        throw new Error("Enter a complete date and time.");
      const utc = utcFromZonedParts(
        { year, month, day, hour, minute, second },
        zone,
      );
      if (!Number.isFinite(utc.getTime()))
        throw new Error("Enter a valid date and time.");
      const parts = zonedFields(utc, zone);
      if (
        Number(parts.hour) !== hour ||
        Number(parts.minute) !== minute ||
        Number(parts.day) !== day ||
        Number(parts.month) !== month ||
        Number(parts.year) !== year ||
        Number(parts.second) !== second
      )
        throw new Error(
          "This local time does not exist because of a clock change. Use an explicit UTC time.",
        );
      onApply({
        date: utc.toISOString(),
        latitude: lat,
        longitude: lon,
        place: label,
        ayanamsha,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please check the input.");
    }
  };
  const settings = (
    <div className={styles.inputForm}>
        <label>
          Time zone
          <input
            required
            value={zone}
            onChange={(e) => setZone(e.target.value)}
            placeholder="UTC or Asia/Kolkata"
          />
        </label>
        {!learning && place && <button
          className={`${styles.button} ${styles.small}`}
          type="button"
          onClick={() => setZone(place.timeZone)}
        >
          Interpret these fields in {place.timeZone}
        </button>}
        <div className={styles.twoFields}>
          <label>
            Latitude
            <input
              required
              type="number"
              step="any"
              min="-90"
              max="90"
              value={latitude}
              onChange={(e) => {
                setLatitude(e.target.value);
                setLabel("Custom coordinates");
                setPlacePending(false);
              }}
            />
          </label>
          <label>
            Longitude
            <input
              required
              type="number"
              step="any"
              min="-180"
              max="180"
              value={longitude}
              onChange={(e) => {
                setLongitude(e.target.value);
                setLabel("Custom coordinates");
                setPlacePending(false);
              }}
            />
          </label>
        </div>
        <label>
          Ayanamsha
          <select
            value={ayanamsha}
            onChange={(e) => setAyanamsha(e.target.value as AyanamshaId)}
          >
            {Object.entries(AYANAMSHA_METADATA).map(([id, a]) => (
              <option key={id} value={id}>
                {a.label} · approximate
              </option>
            ))}
          </select>
        </label>
    </div>
  );
  return (
    <Dialog title={learning ? "Use your birth data" : "Choose your starting sky"} onClose={onClose} learning={learning}>
      <p className={styles.dialogIntro}>
        {learning
          ? "Enter the local birth time and choose a birthplace to calculate your D1 chart."
          : "Use birth data or choose an instant to observe. Changing the starting sky begins a fresh experiment."}
      </p>
      <form onSubmit={submit} className={styles.inputForm}>
        <div className={styles.twoFields}>
          <label>
            {learning ? "Birth date" : "Date"}
            <input required type="date" min="1600-01-01" max="2400-12-31" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label>
            {learning ? "Local birth time" : "Time"}
            <input required type="time" step="1" value={time} onChange={(e) => setTime(e.target.value)} />
          </label>
        </div>
        <PlaceSearch
          value={place}
          onQueryChange={learning ? () => setPlacePending(true) : undefined}
          onChange={(p) => {
            setPlace(p);
            setLabel(`${p.label}, ${p.country}`);
            setLatitude(String(p.latitude));
            setLongitude(String(p.longitude));
            setPlacePending(false);
            if (learning) setZone(p.timeZone);
          }}
        />
        {learning
          ? <details className={styles.inputDetails}><summary>Chart settings · {zone}</summary>{settings}</details>
          : settings}
        <p className={styles.finePrint}>
          Birth data stays on this device. For repeated local times at a daylight-saving transition, enter the known UTC instant.
          {!learning && " Whole-sign houses and mean lunar nodes are used."}
        </p>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <button className={`${styles.button} ${styles.primary}`} type="submit">
          {learning ? "Calculate chart" : "Build this universe →"}
        </button>
      </form>
    </Dialog>
  );
}
