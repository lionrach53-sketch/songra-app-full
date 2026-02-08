/**
 * 🔑 SERVICE MESSAGES VOCAUX POUR SONGRA
 * Support langues locales : Français, Mooré, Dioula, Fulfuldé
 * Lecture automatique des alertes et conseils
 */

class VoiceService {
  constructor() {
    this.synth = window.speechSynthesis;
    this.voices = [];
    this.currentUtterance = null;
    this.isPlaying = false;
    
    // Mapping des langues locales
    this.languageMap = {
      'fr': 'fr-FR',      // Français
      'moore': 'fr-FR',   // Mooré (fallback français, sera remplacé par enregistrements)
      'dioula': 'fr-FR',  // Dioula (fallback français)
      'fulfulde': 'fr-FR' // Fulfuldé (fallback français)
    };

    this.loadVoices();
  }

  /**
   * Charger les voix disponibles
   */
  loadVoices() {
    this.voices = this.synth.getVoices();
    
    // Les voix se chargent de manière asynchrone
    if (this.synth.onvoiceschanged !== undefined) {
      this.synth.onvoiceschanged = () => {
        this.voices = this.synth.getVoices();
      };
    }
  }

  /**
   * Lire un message (Text-to-Speech)
   */
  speak(text, language = 'fr', rate = 0.9) {
    return new Promise((resolve, reject) => {
      if (!this.synth) {
        reject(new Error('Synthèse vocale non supportée'));
        return;
      }

      // Arrêter lecture en cours si nécessaire
      if (this.isPlaying) {
        this.stop();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      this.currentUtterance = utterance;

      // Sélectionner la voix appropriée
      const voice = this.selectVoice(language);
      if (voice) {
        utterance.voice = voice;
      }

      utterance.lang = this.languageMap[language] || 'fr-FR';
      utterance.rate = rate; // Vitesse de lecture (0.8-1.0 = plus lent, mieux pour peu alphabétisés)
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      utterance.onstart = () => {
        this.isPlaying = true;
        console.log('🎧 Lecture vocale démarrée');
      };

      utterance.onend = () => {
        this.isPlaying = false;
        this.currentUtterance = null;
        console.log('✅ Lecture vocale terminée');
        resolve();
      };

      utterance.onerror = (error) => {
        this.isPlaying = false;
        this.currentUtterance = null;
        console.error('❌ Erreur lecture vocale:', error);
        reject(error);
      };

      this.synth.speak(utterance);
    });
  }

  /**
   * Sélectionner la meilleure voix pour une langue
   */
  selectVoice(language) {
    if (this.voices.length === 0) {
      this.loadVoices();
    }

    const langCode = this.languageMap[language] || 'fr-FR';

    // Chercher voix correspondante
    const voice = this.voices.find(v => v.lang === langCode) || 
                  this.voices.find(v => v.lang.startsWith(language)) ||
                  this.voices.find(v => v.lang.startsWith('fr'));

    return voice;
  }

  /**
   * Arrêter la lecture en cours
   */
  stop() {
    if (this.synth && this.isPlaying) {
      this.synth.cancel();
      this.isPlaying = false;
      this.currentUtterance = null;
    }
  }

  /**
   * Mettre en pause
   */
  pause() {
    if (this.synth && this.isPlaying) {
      this.synth.pause();
    }
  }

  /**
   * Reprendre
   */
  resume() {
    if (this.synth && this.isPlaying) {
      this.synth.resume();
    }
  }

  /**
   * Lire un message d'alerte (voix prioritaire)
   */
  async speakAlert(alertText, language = 'fr') {
    // Vitesse légèrement plus lente pour alerte importante
    return this.speak(alertText, language, 0.85);
  }

  /**
   * Lire instructions étape par étape
   */
  async speakInstructions(instructions, language = 'fr', pauseBetween = 1000) {
    for (let i = 0; i < instructions.length; i++) {
      await this.speak(instructions[i], language, 0.9);
      
      // Pause entre les instructions
      if (i < instructions.length - 1) {
        await this.sleep(pauseBetween);
      }
    }
  }

  /**
   * Traductions pré-enregistrées pour messages critiques
   * (à remplacer par vrais enregistrements audio en langues locales)
   */
  getPrerecordedMessage(messageKey, language = 'fr') {
    const messages = {
      'welcome': {
        'fr': 'Bienvenue sur Songra, votre assistant agricole',
        'moore': 'Bienvenue sur Songra', // À remplacer par enregistrement Mooré
        'dioula': 'Bienvenue sur Songra', // À remplacer par enregistrement Dioula
        'fulfulde': 'Bienvenue sur Songra' // À remplacer par enregistrement Fulfuldé
      },
      'sos_activated': {
        'fr': 'Alerte SOS activée. Envoi de votre position en cours',
        'moore': 'SOS activée',
        'dioula': 'SOS activée',
        'fulfulde': 'SOS activée'
      },
      'problem_registered': {
        'fr': 'Votre problème a été enregistré. Un expert vous contactera bientôt',
        'moore': 'Problème enregistré',
        'dioula': 'Problème enregistré',
        'fulfulde': 'Problème enregistré'
      },
      'offline_mode': {
        'fr': 'Mode hors ligne activé. Vos données seront synchronisées plus tard',
        'moore': 'Mode hors ligne',
        'dioula': 'Mode hors ligne',
        'fulfulde': 'Mode hors ligne'
      },
      'disease_detected': {
        'fr': 'Maladie détectée. Écoutez les recommandations',
        'moore': 'Maladie détectée',
        'dioula': 'Maladie détectée',
        'fulfulde': 'Maladie détectée'
      },
      'weather_alert': {
        'fr': 'Alerte météo. Protégez vos cultures',
        'moore': 'Alerte météo',
        'dioula': 'Alerte météo',
        'fulfulde': 'Alerte météo'
      },
      'all_good': {
        'fr': 'Tout va bien. Aucun problème détecté',
        'moore': 'Tout va bien',
        'dioula': 'Tout va bien',
        'fulfulde': 'Tout va bien'
      }
    };

    return messages[messageKey]?.[language] || messages[messageKey]?.['fr'] || '';
  }

  /**
   * Lire un message pré-enregistré
   */
  async speakPrerecorded(messageKey, language = 'fr') {
    const message = this.getPrerecordedMessage(messageKey, language);
    if (message) {
      return this.speak(message, language);
    }
  }

  /**
   * Utilitaire : attendre (pour pauses)
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Vérifier si la synthèse vocale est supportée
   */
  isSupported() {
    return 'speechSynthesis' in window;
  }

  /**
   * Obtenir la liste des langues disponibles
   */
  getAvailableLanguages() {
    return Object.keys(this.languageMap);
  }
}

// Export singleton
export const voiceService = new VoiceService();
export default voiceService;
