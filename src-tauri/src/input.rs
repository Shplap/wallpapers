use crate::audio;
use tauri::{AppHandle, Emitter, WebviewWindow};

use mouse_position::mouse_position::Mouse;
use raw_input::{Core, Display, Event, Listen};
use x_win::get_active_window;

pub fn setup_input(app_handle: &AppHandle, window: WebviewWindow) {
    let scale = Display::get_scale_factor();

    start_fullscreen_watcher(app_handle, window);

    std::thread::spawn(|| {
        Core::start().expect("Failed to start raw-input core");
    });
    Listen::start();
    let input_app_handle = app_handle.clone();
    Listen::subscribe(move |event| {
        input_callback(&input_app_handle, &event, scale);
    });

    let audio_app_handle = app_handle.clone();
    audio::setup_audio(&audio_app_handle);
}

fn start_fullscreen_watcher(app_handle: &AppHandle, window: WebviewWindow) {
    const HIDE_WINDOW: bool = false;
    let app_handle = app_handle.clone();

    std::thread::spawn(move || {
        let mut fullscreen = false;

        loop {
            if let Ok(active_window) = get_active_window() {
                let is_fullscreen = active_window.position.is_full_screen;

                let _ = if fullscreen != is_fullscreen {
                    if is_fullscreen {
                        if HIDE_WINDOW {
                            let _ = window.hide();
                        }
                        Listen::pause();
                        audio::pause_audio();
                    } else {
                        Listen::resume();
                        audio::play_audio();
                        if HIDE_WINDOW {
                            let _ = window.show();
                        }
                    };
                    let _ = app_handle.emit("playing", !is_fullscreen);
                    fullscreen = is_fullscreen;
                };
            }

            std::thread::sleep(std::time::Duration::from_millis(500));
        }
    });
}

fn input_callback(app_handle: &AppHandle, event: &Event, scale: f64) {
    match event {
        Event::MouseMove { .. } => match Mouse::get_mouse_position() {
            Mouse::Position { x, y } => {
                let payload = serde_json::json!({ "x": x as f64 / scale, "y": y as f64 / scale });
                let _ = app_handle.emit("mousemove", payload);
            }
            Mouse::Error => println!("Error getting mouse position"),
        },
        Event::MouseDown { button } => {
            if let Ok(active_window) = get_active_window() {
                #[cfg(target_os = "windows")]
                if active_window.title == "Program Manager" {
                    let _ = app_handle.emit("mousedown", format!("{:?}", button));
                }
            }
        }
        Event::MouseUp { button } => {
            if let Ok(active_window) = get_active_window() {
                #[cfg(target_os = "windows")]
                if active_window.title == "Program Manager" {
                    let _ = app_handle.emit("mouseup", format!("{:?}", button));
                }
            }
        }
        _ => {}
    }
}
