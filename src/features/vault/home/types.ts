import type { LucideIcon } from 'lucide-react';
import type { ScreenRoute } from '../../../types/navigation';

export type { ScreenRoute };

export type Mood = 'tenang' | 'cemas' | 'butuh_teman';
export type SoundId = 'off' | 'rain' | 'waves' | 'forest';
export type PlayableSoundId = Exclude<SoundId, 'off'>;
export type EvidenceKind = 'photo' | 'audio' | 'document' | 'note';

export interface EvidencePreview {
  id: string;
  title: string;
  timestamp: string;
  kind: EvidenceKind;
}

export interface MoodConfig {
  icon: LucideIcon;
  label: string;
  
  message: string;
  
  chipActive: string;
  
  glow: readonly [string, string, string];
}

export interface SoundOption {
  id: SoundId;
  label: string;
  icon: LucideIcon;
}

export interface BreathingPhase {
  id: 'inhale' | 'exhale';
  label: string;
  hint: string;
  seconds: number;
  
  scale: number;
}

export interface ActionConfig {
  id: string;
  label: string;
  hint: string;
  icon: LucideIcon;
  screen: ScreenRoute;
  
  bubble: string;
}

export interface IconStyle {
  icon: LucideIcon;
  
  tone: string;
}

export interface GardenBloom {
  id: number;
  
  variant: number;
}
