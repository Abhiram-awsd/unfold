/**
 * Building blocks any template can use. Each is self-contained (its own CSS) and themed with CSS variables.
 *  TileBanner   cover photo as a tiled, interactive mosaic (--tb-accent, --tb-ground, --tb-radius)
 *  LocalTime    the owner's live local time, optionally compared with the visitor's (zone from lib/timezone.ts)
 *  ViewCount    eye icon + all-time visits, counting up
 *  CountUp      a number that counts up when seen
 *  Decrypt      text that scrambles into place
 *  Magnet       links that lean toward the cursor
 *  HoverPreview floating image preview for list rows with data-preview
 *  ClickSpark   a burst of lines on click (--fx-spark)
 *  Marquee      sideways-scrolling text that reacts to scrolling
 *  CursorBubble a round label (data-cursor="View") that follows the cursor (--fx-bubble, --fx-on-bubble)
 */
export { TileBanner } from "./TileBanner";
export { LocalTime } from "./LocalTime";
export { ViewCount } from "./ViewCount";
export { CountUp } from "./CountUp";
export { Decrypt } from "./Decrypt";
export { Magnet } from "./Magnet";
export { HoverPreview } from "./HoverPreview";
export { ClickSpark } from "./ClickSpark";
export { Marquee } from "./Marquee";
export { CursorBubble } from "./CursorBubble";
export { MetaBits } from "./MetaBits";
