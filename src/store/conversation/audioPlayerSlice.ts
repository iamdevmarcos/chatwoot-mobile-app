import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { RootState } from '@/store';

interface AudioPlayerState {
  currentPlayingAudioSrc: string;
  playbackSpeed: number;
}

const initialState: AudioPlayerState = {
  currentPlayingAudioSrc: '',
  playbackSpeed: 1,
};

const audioPlayerSlice = createSlice({
  name: 'audioPlayer',
  initialState,
  reducers: {
    setCurrentPlayingAudioSrc: (state, action: PayloadAction<string>) => {
      state.currentPlayingAudioSrc = action.payload;
    },
    setPlaybackSpeed: (state, action: PayloadAction<number>) => {
      state.playbackSpeed = action.payload;
    },
  },
});

// Selector
export const selectCurrentPlayingAudioSrc = (state: RootState) => {
  return state.audioPlayer?.currentPlayingAudioSrc;
};

export const selectPlaybackSpeed = (state: RootState) => state.audioPlayer.playbackSpeed;

// Actions
export const { setCurrentPlayingAudioSrc, setPlaybackSpeed } = audioPlayerSlice.actions;

export default audioPlayerSlice.reducer;
