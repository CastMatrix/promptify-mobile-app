import { createSound } from 'react-native-nitro-sound';

import { logger } from '../../../core/logging/logger';

type Sound = ReturnType<typeof createSound>;

type ProgressListener = (positionMs: number, durationMs: number) => void;
type EndListener = (url: string) => void;

/** Close enough that a correction would be heard as a skip. */
const SEEK_TOLERANCE_MS = 350;

/**
 * The one audio player behind every turntable. Playback state lives in the shared
 * session; this class only makes the speaker match it.
 */
class VinylAudio {
  private sound: Sound | null = null;
  private loadedUrl: string | null = null;
  private playing = false;
  private positionMs = 0;
  private queue: Promise<void> = Promise.resolve();
  private readonly progress = new Set<ProgressListener>();
  private readonly ended = new Set<EndListener>();

  onProgress(listener: ProgressListener): () => void {
    this.progress.add(listener);
    return () => {
      this.progress.delete(listener);
    };
  }

  onEnd(listener: EndListener): () => void {
    this.ended.add(listener);
    return () => {
      this.ended.delete(listener);
    };
  }

  currentPosition(): number {
    return this.positionMs;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  playFrom(url: string, positionMs: number): Promise<void> {
    return this.enqueue(async () => {
      const sound = this.instance();
      if (this.loadedUrl !== url) {
        if (this.loadedUrl) {
          await sound.stopPlayer().catch(() => undefined);
        }
        this.positionMs = 0;
        await sound.startPlayer(url);
        this.loadedUrl = url;
        this.playing = true;
        if (positionMs > SEEK_TOLERANCE_MS) {
          await sound.seekToPlayer(positionMs);
          this.positionMs = positionMs;
        }
        return;
      }
      if (Math.abs(this.positionMs - positionMs) > SEEK_TOLERANCE_MS) {
        await sound.seekToPlayer(positionMs);
        this.positionMs = positionMs;
      }
      if (!this.playing) {
        await sound.resumePlayer();
        this.playing = true;
      }
    });
  }

  pauseAt(url: string, positionMs: number): Promise<void> {
    return this.enqueue(async () => {
      if (this.loadedUrl !== url || !this.sound) {
        this.positionMs = positionMs;
        return;
      }
      if (this.playing) {
        await this.sound.pausePlayer();
        this.playing = false;
      }
      if (Math.abs(this.positionMs - positionMs) > SEEK_TOLERANCE_MS) {
        await this.sound.seekToPlayer(positionMs);
        this.positionMs = positionMs;
      }
    });
  }

  stop(): Promise<void> {
    return this.enqueue(async () => {
      if (this.sound && this.loadedUrl) {
        await this.sound.stopPlayer().catch(() => undefined);
      }
      this.loadedUrl = null;
      this.playing = false;
    });
  }

  private enqueue(work: () => Promise<void>): Promise<void> {
    const next = this.queue.then(work, work);
    this.queue = next.catch(error => {
      logger.warn('Vinyl audio command failed', {
        error: error instanceof Error ? error.message : String(error),
      });
    });
    return next;
  }

  private instance(): Sound {
    if (this.sound) {
      return this.sound;
    }
    const sound = createSound();
    sound.setSubscriptionDuration(0.1);
    sound.addPlayBackListener(meta => {
      this.positionMs = meta.currentPosition;
      this.progress.forEach(listener =>
        listener(meta.currentPosition, meta.duration),
      );
    });
    sound.addPlaybackEndListener(() => {
      const url = this.loadedUrl;
      this.loadedUrl = null;
      this.playing = false;
      if (url) {
        this.ended.forEach(listener => listener(url));
      }
    });
    this.sound = sound;
    return sound;
  }
}

export const vinylAudio = new VinylAudio();
