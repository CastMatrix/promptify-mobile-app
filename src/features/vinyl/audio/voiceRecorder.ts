import {
  AudioEncoderAndroidType,
  AudioSourceAndroidType,
  createSound,
  OutputFormatAndroidType,
} from 'react-native-nitro-sound';

import { AppError } from '../../../core/errors/AppError';
import { requestMicrophonePermission } from '../../../core/permissions/permissions';
import { vinylAudio } from './vinylAudio';

type Sound = ReturnType<typeof createSound>;

export const VOICE_CONTENT_TYPE = 'audio/mp4';

export interface VoiceClip {
  uri: string;
  durationMs: number;
}

/** AAC in an MP4 container on both platforms, which the server accepts as audio/mp4. */
const VOICE_SETTINGS = {
  AudioSourceAndroid: AudioSourceAndroidType.MIC,
  OutputFormatAndroid: OutputFormatAndroidType.MPEG_4,
  AudioEncoderAndroid: AudioEncoderAndroidType.AAC,
  AVFormatIDKeyIOS: 'aac' as const,
  AVNumberOfChannelsKeyIOS: 1,
  AudioChannels: 1,
  AudioSamplingRate: 44_100,
  AudioEncodingBitRate: 96_000,
};

class VoiceRecorder {
  private sound: Sound | null = null;
  private elapsedMs = 0;
  private recording = false;

  async start(onTick: (elapsedMs: number) => void): Promise<void> {
    if (this.recording) {
      return;
    }
    const allowed = await requestMicrophonePermission();
    if (!allowed) {
      throw new AppError(
        'microphone',
        'Allow microphone access in Settings to record a voice message.',
      );
    }
    await vinylAudio.stop();
    const sound = this.instance();
    this.elapsedMs = 0;
    sound.removeRecordBackListener();
    sound.addRecordBackListener(meta => {
      this.elapsedMs = meta.currentPosition;
      onTick(meta.currentPosition);
    });
    await sound.startRecorder(undefined, VOICE_SETTINGS, false);
    this.recording = true;
  }

  async stop(): Promise<VoiceClip> {
    const sound = this.instance();
    const uri = await sound.stopRecorder();
    sound.removeRecordBackListener();
    this.recording = false;
    return { uri, durationMs: Math.round(this.elapsedMs) };
  }

  async cancel(): Promise<void> {
    if (!this.recording) {
      return;
    }
    await this.stop().catch(() => undefined);
  }

  private instance(): Sound {
    if (!this.sound) {
      this.sound = createSound();
      this.sound.setSubscriptionDuration(0.1);
    }
    return this.sound;
  }
}

export const voiceRecorder = new VoiceRecorder();
