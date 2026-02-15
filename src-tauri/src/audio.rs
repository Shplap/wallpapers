use lazy_static::lazy_static;
use ruhear::{rucallback, RUBuffers, RUHear};
use spectrum_analyzer::{samples_fft_to_spectrum, windows::hann_window, FrequencyLimit};
use std::sync::mpsc::{channel, Sender};
use std::sync::{Arc, Mutex};
use tauri::{AppHandle, Emitter};

const FFT_SIZE: usize = 128;
const BAR_COUNT: usize = 64;

enum AudioCommand {
    Play,
    Pause,
}
lazy_static! {
    static ref AUDIO_SENDER: Mutex<Option<Sender<AudioCommand>>> = Mutex::new(None);
}

pub fn setup_audio(app_handle: &AppHandle) {
    let app_handle = app_handle.clone();

    let callback = move |audio_buffers: RUBuffers| {
        let mut audio = Vec::with_capacity(audio_buffers.len() * BAR_COUNT);

        for samples in &audio_buffers {
            let fft_samples = resample_to_len(&samples, FFT_SIZE);
            let hann = hann_window(&fft_samples);

            if let Ok(spectrum) = samples_fft_to_spectrum(&hann, 48000, FrequencyLimit::All, None) {
                let len = (spectrum.data().len() - 1) as f64;

                audio.extend(
                    spectrum
                        .data()
                        .iter()
                        .enumerate()
                        .skip(1)
                        .take(BAR_COUNT)
                        .map(|(i, (_, fr_val))| {
                            let weight = ((i as f64) / len).sqrt();
                            (fr_val.val() as f64 * weight / 2.0) as f32
                        }),
                );
            }
        }

        let _ = app_handle.emit("audio", audio);
    };

    let callback = rucallback!(callback);
    let (tx, rx) = channel::<AudioCommand>();

    if let Ok(mut sender) = AUDIO_SENDER.lock() {
        *sender = Some(tx);
    }

    std::thread::spawn(move || {
        let mut ruhear = RUHear::new(callback);
        let _ = ruhear.start();

        while let Ok(cmd) = rx.recv() {
            match cmd {
                AudioCommand::Play => {
                    let _ = ruhear.start();
                }
                AudioCommand::Pause => {
                    let _ = ruhear.stop();
                }
            }
        }
    });
}

pub fn pause_audio() {
    if let Ok(sender) = AUDIO_SENDER.lock() {
        if let Some(tx) = sender.as_ref() {
            let _ = tx.send(AudioCommand::Pause);
        }
    }
}

pub fn play_audio() {
    if let Ok(sender) = AUDIO_SENDER.lock() {
        if let Some(tx) = sender.as_ref() {
            let _ = tx.send(AudioCommand::Play);
        }
    }
}

fn resample_to_len(samples: &[f32], target_len: usize) -> Vec<f32> {
    let n = samples.len();
    if n == target_len {
        return samples.to_vec();
    }

    (0..target_len)
        .map(|i| {
            let t = i as f32 * (n - 1) as f32 / (target_len - 1) as f32;
            let idx = t as usize;
            let frac = t - idx as f32;
            let next = samples.get(idx + 1).unwrap_or(&samples[idx]);
            samples[idx] * (1.0 - frac) + next * frac
        })
        .collect()
}
