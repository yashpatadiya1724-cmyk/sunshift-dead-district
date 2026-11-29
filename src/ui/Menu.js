// FILE: src/ui/Menu.js
import { ScoreSystem } from '../core/ScoreSystem.js';
import { events } from '../core/Events.js';

export class Menu {
  constructor(game) {
    this.game = game;
    this.game.menu = this;

    // Cache Panel Elements
    this.container = document.getElementById('menu-container') || document.getElementById('menu-layer');
    this.loadingScreen = document.getElementById('loading-screen');
    this.mainMenu = document.getElementById('main-menu');
    this.controlsPanel = document.getElementById('controls-panel');
    this.settingsPanel = document.getElementById('settings-panel');
    this.pauseMenu = document.getElementById('pause-menu');
    this.gameoverPanel = document.getElementById('gameover-panel');
    this.creditsPanel = document.getElementById('credits-panel');

    // Stats Elements on Gameover Panel
    this.gameoverTitle = document.getElementById('gameover-title');
    this.gameoverSubtitle = document.getElementById('gameover-subtitle');
    this.statTime = document.getElementById('stat-time');
    this.statKills = document.getElementById('stat-kills');
    this.statRelays = document.getElementById('stat-relays');
    this.statShifts = document.getElementById('stat-shifts');

    // Settings Controls
    this.sliderVolume = document.getElementById('slider-volume');
    this.sliderSens = document.getElementById('slider-sens');
    this.sliderFov = document.getElementById('slider-fov');
    this.checkInvert = document.getElementById('check-invert');
    this.qualityBtns = document.querySelectorAll('.btn-quality');
    this.diffBtns = document.querySelectorAll('.btn-diff');

    // Records Elements
    this.mainBestTime = document.getElementById('main-best-time');
    this.mainBestKills = document.getElementById('main-best-kills');
    this.mainBestScore = document.getElementById('main-best-score');
    this.gameoverBestTime = document.getElementById('gameover-best-time');
    this.gameoverBestKills = document.getElementById('gameover-best-kills');

    // Keep track of previous menu to return cleanly
    this.settingsReturnTarget = this.mainMenu;

    this.bindButtons();
    this.bindSettings();
    this.bindDifficulty();
    this.initKeyboardNav();
    this.initEvents();
    this.updateDifficultyDisplay();
    this.updateRecordsDisplay();

    // Immediately display Main Menu (bypass blocking loading stall)
    this.showPanel(this.mainMenu);
    try {
      this.game.showMenu();
    } catch (e) {
      console.warn('Game.showMenu init notice:', e);
    }
  }

  showPanel(panel) {
    this.currentPanel = panel;
    const panels = [
      this.loadingScreen,
      this.mainMenu,
      this.controlsPanel,
      this.settingsPanel,
      this.pauseMenu,
      this.gameoverPanel,
      this.creditsPanel
    ];

    panels.forEach(p => {
      if (p) {
        if (p === panel) {
          p.classList.remove('hidden-panel');
          p.style.display = 'flex';
        } else {
          p.classList.add('hidden-panel');
          p.style.display = 'none';
        }
      }
    });

    if (this.container) {
      this.container.style.display = panel ? 'flex' : 'none';
    }

    if (panel) {
      if (panel === this.mainMenu) {
        this.updateRecordsDisplay();
        this.updateDifficultyDisplay();
      }
      this.focusFirstElement(panel);
    }
  }

  bindButtons() {
    const bindClick = (id, handler) => {
      const btn = document.getElementById(id);
      if (btn) {
        const trigger = (e) => {
          if (e) {
            e.preventDefault();
            e.stopPropagation();
          }
          try {
            if (this.game && this.game.sound) {
              if (typeof this.game.sound.playClick === 'function') {
                this.game.sound.playClick();
              } else if (typeof this.game.sound.uiClick === 'function') {
                this.game.sound.uiClick();
              }
            }
          } catch (soundErr) {
            console.warn('[MENU] Audio click notice:', soundErr);
          }

          try {
            handler();
          } catch (handlerErr) {
            console.error(`[MENU] Error executing handler for #${id}:`, handlerErr);
          }
        };

        btn.addEventListener('click', trigger);
      } else {
        console.warn(`[MENU] Button element #${id} not found in DOM`);
      }
    };

    // Main Menu Buttons
    bindClick('btn-play', () => {
      this.showPanel(null); // Instantly dismiss menu UI
      this.game.start();
    });
    bindClick('btn-controls', () => this.showPanel(this.controlsPanel));
    bindClick('btn-settings', () => {
      this.settingsReturnTarget = this.mainMenu;
      this.syncSettingsUI();
      this.showPanel(this.settingsPanel);
    });
    bindClick('btn-credits', () => this.showPanel(this.creditsPanel));

    // Back Buttons
    bindClick('btn-controls-back', () => this.showPanel(this.mainMenu));
    bindClick('btn-settings-back', () => {
      this.game.saveSettings();
      this.showPanel(this.settingsReturnTarget);
    });
    bindClick('btn-credits-back', () => this.showPanel(this.mainMenu));

    // Pause Menu Buttons
    bindClick('btn-resume', () => this.game.resume());
    bindClick('btn-pause-settings', () => {
      this.settingsReturnTarget = this.pauseMenu;
      this.syncSettingsUI();
      this.showPanel(this.settingsPanel);
    });
    bindClick('btn-restart', () => this.game.restart());
    bindClick('btn-pause-menu', () => this.game.showMenu());

    // Game Over Buttons
    bindClick('btn-checkpoint-retry', () => {
      if (this.game && typeof this.game.retryFromCheckpoint === 'function') {
        this.game.retryFromCheckpoint();
      }
    });
    bindClick('btn-play-again', () => this.game.restart());
    bindClick('btn-over-menu', () => this.game.showMenu());
  }

  bindSettings() {
    // 1. Master Volume
    if (this.sliderVolume) {
      this.sliderVolume.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (typeof this.game.setVolume === 'function') {
          this.game.setVolume(val);
        } else {
          this.game.settings.volume = val;
          if (this.game.sound) this.game.sound.setMasterVolume(val);
        }
      });
    }

    // 2. Mouse Sensitivity
    if (this.sliderSens) {
      this.sliderSens.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value);
        if (typeof this.game.setSensitivity === 'function') {
          this.game.setSensitivity(val);
        } else {
          this.game.settings.sensitivity = val;
          if (this.game.player) this.game.player.sensitivity = val;
        }
      });
    }

    // 3. Field of View (FOV)
    if (this.sliderFov) {
      this.sliderFov.addEventListener('input', (e) => {
        const val = parseInt(e.target.value, 10);
        if (typeof this.game.setFov === 'function') {
          this.game.setFov(val);
        } else {
          this.game.settings.fov = val;
          if (this.game.camera) {
            this.game.camera.fov = val;
            this.game.camera.updateProjectionMatrix();
          }
        }
      });
    }

    // 4. Invert Mouse Y
    if (this.checkInvert) {
      this.checkInvert.addEventListener('change', (e) => {
        const val = e.target.checked;
        if (typeof this.game.setInvertY === 'function') {
          this.game.setInvertY(val);
        } else {
          this.game.settings.invertY = val;
          if (this.game.player) this.game.player.invertY = val;
        }
      });
    }

    // 5. Quality Presets (AUTO / LOW / MEDIUM / HIGH / ULTRA)
    this.qualityBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        try {
          if (this.game && this.game.sound) {
            if (typeof this.game.sound.playClick === 'function') this.game.sound.playClick();
            else if (typeof this.game.sound.uiClick === 'function') this.game.sound.uiClick();
          }
        } catch {}
        const q = btn.dataset.quality;
        this.qualityBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        if (q === 'AUTO') {
          if (typeof this.game.setAutoQuality === 'function') {
            this.game.setAutoQuality();
          }
        } else {
          if (typeof this.game.applyQuality === 'function') {
            this.game.applyQuality(q, false);
          } else if (typeof this.game.setQuality === 'function') {
            this.game.setQuality(q, false);
          }
        }
        this.updateTierDisplay();
      });
    });
  }

  bindDifficulty() {
    if (!this.diffBtns) return;
    this.diffBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        try {
          if (this.game && this.game.sound) {
            if (typeof this.game.sound.playClick === 'function') this.game.sound.playClick();
            else if (typeof this.game.sound.uiClick === 'function') this.game.sound.uiClick();
          }
        } catch {}
        const diff = btn.dataset.difficulty;
        if (this.game) {
          if (typeof this.game.setDifficulty === 'function') {
            this.game.setDifficulty(diff);
          } else if (this.game.settings) {
            this.game.settings.difficulty = diff;
            this.game.saveSettings();
          }
        }
        this.updateDifficultyDisplay();
      });
    });
  }

  updateDifficultyDisplay() {
    const current = (this.game?.settings?.difficulty || 'NORMAL').toUpperCase();
    if (this.diffBtns) {
      this.diffBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.difficulty === current);
      });
    }
  }

  formatTime(seconds) {
    const total = Math.floor(seconds || 0);
    const m = Math.floor(total / 60).toString().padStart(2, '0');
    const s = (total % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  initKeyboardNav() {
    window.addEventListener('keydown', (e) => {
      // Only process when a menu panel is active
      if (!this.currentPanel || this.currentPanel.style.display === 'none') {
        return;
      }

      const focusable = this.getFocusableElements(this.currentPanel);
      if (focusable.length === 0) return;

      const activeIdx = focusable.indexOf(document.activeElement);

      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        if (document.activeElement?.type === 'range' && e.key === 'ArrowRight') {
          return;
        }
        e.preventDefault();
        const nextIdx = (activeIdx + 1) % focusable.length;
        this.setElementFocus(focusable[nextIdx]);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        if (document.activeElement?.type === 'range' && e.key === 'ArrowLeft') {
          return;
        }
        e.preventDefault();
        const prevIdx = (activeIdx - 1 + focusable.length) % focusable.length;
        this.setElementFocus(focusable[prevIdx]);
      } else if (e.key === 'Enter') {
        if (document.activeElement && typeof document.activeElement.click === 'function') {
          e.preventDefault();
          document.activeElement.click();
        }
      }
    });
  }

  getFocusableElements(panel) {
    if (!panel) return [];
    const elements = Array.from(panel.querySelectorAll('button:not([disabled]), input:not([disabled])'));
    return elements.filter(el => {
      return el.offsetParent !== null &&
             window.getComputedStyle(el).display !== 'none' &&
             window.getComputedStyle(el).visibility !== 'hidden';
    });
  }

  focusFirstElement(panel) {
    setTimeout(() => {
      const focusable = this.getFocusableElements(panel);
      if (focusable.length > 0) {
        const primary = focusable.find(el => el.classList.contains('primary')) || focusable[0];
        this.setElementFocus(primary);
      }
    }, 40);
  }

  setElementFocus(el) {
    if (!el) return;
    el.focus();
    el.classList.add('keyboard-focus');
    el.addEventListener('blur', () => el.classList.remove('keyboard-focus'), { once: true });
  }

  updateRecordsDisplay() {
    const rec = this.game?.records || { bestSurvivalTime: 0, bestKills: 0 };
    const timeFormatted = this.formatTime(rec.bestSurvivalTime);

    if (this.mainBestScore) this.mainBestScore.textContent = ScoreSystem.loadBest().toLocaleString('en-US');
    if (this.mainBestTime) this.mainBestTime.textContent = timeFormatted;
    if (this.mainBestKills) this.mainBestKills.textContent = rec.bestKills || 0;
    if (this.gameoverBestTime) this.gameoverBestTime.textContent = timeFormatted;
    if (this.gameoverBestKills) this.gameoverBestKills.textContent = rec.bestKills || 0;
  }

  syncSettingsUI() {
    if (this.sliderVolume && this.game.settings.volume !== undefined) {
      this.sliderVolume.value = this.game.settings.volume;
    }
    if (this.sliderSens && this.game.settings.sensitivity !== undefined) {
      this.sliderSens.value = this.game.settings.sensitivity;
    }
    if (this.sliderFov && this.game.settings.fov !== undefined) {
      this.sliderFov.value = this.game.settings.fov;
    }
    if (this.checkInvert && this.game.settings.invertY !== undefined) {
      this.checkInvert.checked = !!this.game.settings.invertY;
    }
    this.updateTierDisplay();
  }

  updateTierDisplay() {
    const isAuto = (this.game.settings.qualityMode === 'AUTO');
    if (this.qualityBtns) {
      this.qualityBtns.forEach(btn => {
        if (isAuto) {
          btn.classList.toggle('active', btn.dataset.quality === 'AUTO');
        } else {
          btn.classList.toggle('active', btn.dataset.quality === this.game.settings.quality);
        }
      });
    }
    const tierDisplayEl = document.getElementById('quality-tier-display');
    if (tierDisplayEl) {
      const mode = isAuto ? 'AUTO' : 'MANUAL';
      tierDisplayEl.innerText = `ACTIVE TIER: ${this.game.settings.quality} (${mode})`;
    }
  }

  initEvents() {
    events.on('stateChange', (payload) => {
      const state = typeof payload === 'string' ? payload : payload?.state;
      const stats = (typeof payload === 'object' && payload?.stats) ? payload.stats : (this.game.stats || {});

      switch (state) {
        case 'MENU':
          this.showPanel(this.mainMenu);
          break;
        case 'PLAYING':
          this.showPanel(null); // Hide all menu overlays
          break;
        case 'PAUSE':
        case 'PAUSED':
          this.showPanel(this.pauseMenu);
          break;
        case 'WIN':
        case 'LOSE':
          this.populateGameOver(state, stats);
          this.showPanel(this.gameoverPanel);
          break;
      }
    });
  }

  populateGameOver(state, stats = {}) {
    const isWin = state === 'WIN';
    const ending = this.game.missionManager?.chosenEnding;
    const currentMission = this.game.missionManager?.getCurrentMission();
    const missionIdx = this.game.missionManager?.currentMissionIndex || 0;

    const missionTxtEl = document.getElementById('gameover-mission');
    const missionsDoneEl = document.getElementById('stat-missions');
    const btnRetry = document.getElementById('btn-checkpoint-retry');
    const btnPlayAgain = document.getElementById('btn-play-again');

    if (isWin) {
      if (ending === 'A') {
        if (this.gameoverTitle) {
          this.gameoverTitle.textContent = 'SURVIVOR — EVACUATION SUCCESSFUL';
          this.gameoverTitle.className = 'title-win';
        }
        if (this.gameoverSubtitle) {
          this.gameoverSubtitle.textContent = 'The helicopter lifts off. Haven City burns below, but you are alive. Some nights you still hear the Shift.';
        }
        if (missionTxtEl) {
          missionTxtEl.textContent = 'ENDING A: THE ESCAPE';
        }
      } else {
        if (this.gameoverTitle) {
          this.gameoverTitle.textContent = 'REDEEMER — THE SHIFT ENDS';
          this.gameoverTitle.className = 'title-win';
        }
        if (this.gameoverSubtitle) {
          this.gameoverSubtitle.textContent = 'The Array dies. The sky stops flipping. Dawn finally stays. You stay too, to rebuild what you broke.';
        }
        if (missionTxtEl) {
          missionTxtEl.textContent = 'ENDING B: DAWN RESTORED';
        }
      }

      if (missionsDoneEl) missionsDoneEl.textContent = '6 / 6';
      if (btnRetry) btnRetry.style.display = 'none';
      if (btnPlayAgain) btnPlayAgain.textContent = 'PLAY AGAIN';
    } else {
      if (this.gameoverTitle) {
        this.gameoverTitle.textContent = 'SIGNAL LOST — YOU DIED';
        this.gameoverTitle.className = 'title-lose';
      }
      if (this.gameoverSubtitle) {
        this.gameoverSubtitle.textContent = currentMission
          ? `Failed during Mission ${currentMission.id}: ${currentMission.title}`
          : 'The infected overwhelmed your position.';
      }
      if (missionTxtEl) {
        missionTxtEl.textContent = currentMission ? `OBJECTIVE: ${currentMission.objective}` : '';
      }
      if (missionsDoneEl) {
        missionsDoneEl.textContent = `${Math.min(6, missionIdx)} / 6`;
      }
      if (btnRetry) {
        btnRetry.style.display = 'inline-block';
        btnRetry.textContent = `RETRY FROM MISSION ${currentMission ? currentMission.id : 1}`;
      }
      if (btnPlayAgain) {
        btnPlayAgain.textContent = 'RESTART CAMPAIGN';
      }
    }

    const totalSeconds = Math.floor(stats.survivalTime || stats.timeSurvived || 0);
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = (totalSeconds % 60).toString().padStart(2, '0');

    if (this.statTime) this.statTime.textContent = `${m}:${s}`;
    if (this.statKills) this.statKills.textContent = stats.zombiesKilled || 0;
    if (this.statRelays) this.statRelays.textContent = `${stats.relaysCollected || 0} / 4`;
    if (this.statShifts) this.statShifts.textContent = stats.shiftsSurvived || 0;

    this.updateRecordsDisplay();
  }
}
