/**
 * 🔑 MODULE SOS POUR SONGRA - PRIORITÉ CRITIQUE
 * Gestion des urgences avec géolocalisation
 * Accessible depuis n'importe où dans l'app
 */

import React, { useState, useEffect } from 'react';
import { AlertTriangle, MapPin, Phone, X, Check, User, Clock } from 'lucide-react';
import { SOSButton, AlertCard, AlertStatus, PictogramButton, VisualLoader } from './Pictograms';
import { voiceService } from '../services/voiceService';
import { offlineService } from '../services/offlineService';

/**
 * Types d'urgence
 */
const EMERGENCY_TYPES = {
  ACCIDENT: 'accident',
  ATTACK: 'attack',
  FIRE: 'fire',
  ANIMAL_SICK: 'animal_sick',
  COMMUNITY: 'community'
};

/**
 * Composant principal SOS
 */
export const SOSModule = ({ phoneNumber, onClose, language = 'fr' }) => {
  const [step, setStep] = useState('type'); // type -> confirm -> sending -> sent
  const [emergencyType, setEmergencyType] = useState(null);
  const [location, setLocation] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(null);

  // Types d'urgence disponibles
  const emergencyTypes = [
    {
      id: EMERGENCY_TYPES.ACCIDENT,
      label: language === 'fr' ? 'Accident grave' : 'Accident',
      icon: '🚨',
      color: 'red',
      description: language === 'fr' ? 'Blessure, chute, empoisonnement' : 'Blessure'
    },
    {
      id: EMERGENCY_TYPES.ATTACK,
      label: language === 'fr' ? 'Attaque / Vol' : 'Attaque',
      icon: '⚔️',
      color: 'red',
      description: language === 'fr' ? 'Agression, vol de bétail' : 'Vol'
    },
    {
      id: EMERGENCY_TYPES.FIRE,
      label: language === 'fr' ? 'Incendie' : 'Feu',
      icon: '🔥',
      color: 'orange',
      description: language === 'fr' ? 'Feu dans champ ou habitation' : 'Feu'
    },
    {
      id: EMERGENCY_TYPES.ANIMAL_SICK,
      label: language === 'fr' ? 'Animal très malade' : 'Animal malade',
      icon: '🐄',
      color: 'orange',
      description: language === 'fr' ? 'Maladie grave, mort subite' : 'Maladie'
    },
    {
      id: EMERGENCY_TYPES.COMMUNITY,
      label: language === 'fr' ? 'Urgence communautaire' : 'Communauté',
      icon: '🌍',
      color: 'yellow',
      description: language === 'fr' ? 'Catastrophe, inondation' : 'Catastrophe'
    }
  ];

  // Obtenir la géolocalisation au montage
  useEffect(() => {
    getLocation();
  }, []);

  // Récupérer la position GPS
  const getLocation = () => {
    if (!navigator.geolocation) {
      setError(language === 'fr' ? 'Géolocalisation non disponible' : 'GPS non disponible');
      return;
    }

    setLoadingLocation(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Date.now()
        });
        setLoadingLocation(false);
        console.log('📍 Position obtenue:', position.coords);
      },
      (error) => {
        console.error('Erreur géolocalisation:', error);
        setError(language === 'fr' ? 'Position non disponible' : 'Position impossible');
        setLoadingLocation(false);
        // Continuer quand même sans position précise
      },
      {
        enableHighAccuracy: false, // Moins de batterie
        timeout: 10000,
        maximumAge: 60000 // Cache 1 min OK pour urgence
      }
    );
  };

  // Sélectionner le type d'urgence
  const handleEmergencyTypeSelect = async (type) => {
    setEmergencyType(type);
    setStep('confirm');
    
    // Lecture vocale
    await voiceService.speak(
      language === 'fr' 
        ? `Urgence : ${type.label}. Confirmez pour envoyer l'alerte.`
        : `${type.label}. Confirmer ?`,
      language
    );
  };

  // Confirmer et envoyer l'alerte SOS
  const handleConfirmSOS = async () => {
    setSending(true);
    setStep('sending');

    try {
      // Annoncer vocalement
      await voiceService.speakPrerecorded('sos_activated', language);

      // Préparer les données SOS
      const sosData = {
        phoneNumber,
        type: emergencyType.id,
        location: location || { 
          latitude: null, 
          longitude: null, 
          note: 'Position non disponible' 
        },
        timestamp: Date.now(),
        urgent: true
      };

      // Vérifier connexion
      if (offlineService.checkConnection()) {
        // Envoi direct au backend
        await sendSOSToBackend(sosData);
      } else {
        // Sauvegarder localement et envoyer SMS de secours
        await offlineService.savePendingAction('sos', sosData);
        await sendSOSSMS(sosData);
      }

      setSent(true);
      setStep('sent');

      // Message vocal de confirmation
      await voiceService.speak(
        language === 'fr'
          ? 'Alerte SOS envoyée. Les secours sont prévenus.'
          : 'SOS envoyé',
        language
      );

    } catch (err) {
      console.error('Erreur envoi SOS:', err);
      setError(language === 'fr' ? 'Erreur envoi. Appelez directement.' : 'Erreur. Appeler.');
    } finally {
      setSending(false);
    }
  };

  // Envoyer SOS au backend
  const sendSOSToBackend = async (sosData) => {
    // À implémenter : appel API
    console.log('📡 Envoi SOS au backend:', sosData);
    
    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';
    
    const response = await fetch(`${API_URL}/sos/alert`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sosData)
    });

    if (!response.ok) {
      throw new Error('Erreur serveur');
    }

    return response.json();
  };

  // Envoyer SMS de secours (fallback offline)
  const sendSOSSMS = async (sosData) => {
    // Simulation envoi SMS
    // En production : intégration SMS Gateway (Twilio, etc.)
    console.log('📱 SMS SOS de secours:', sosData);
    
    // Format SMS : "SOS [type] depuis [phone]. Position: [lat,lng]. Heure: [time]"
    const smsText = `SOS ${sosData.type} depuis ${sosData.phoneNumber}. Position: ${sosData.location.latitude || 'inconnue'},${sosData.location.longitude || 'inconnue'}`;
    
    // Simulation
    await new Promise(resolve => setTimeout(resolve, 1000));
  };

  // Retour arrière
  const handleBack = () => {
    if (step === 'confirm') {
      setStep('type');
      setEmergencyType(null);
    } else if (step === 'sent') {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="bg-red-600 text-white p-6 rounded-t-2xl flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle size={40} />
            <div>
              <h2 className="text-3xl font-black">SOS</h2>
              <p className="text-lg">{language === 'fr' ? 'Urgence' : 'Urgence'}</p>
            </div>
          </div>
          {step !== 'sending' && step !== 'sent' && (
            <button
              onClick={onClose}
              className="bg-white text-red-600 rounded-full p-2 hover:bg-gray-100"
            >
              <X size={24} />
            </button>
          )}
        </div>

        <div className="p-6">
          {/* Géolocalisation en cours */}
          {loadingLocation && (
            <div className="mb-6 bg-blue-50 border-2 border-blue-300 rounded-xl p-4 flex items-center gap-3">
              <MapPin className="text-blue-600 animate-pulse" size={24} />
              <span className="text-lg">
                {language === 'fr' ? 'Recherche de votre position...' : 'Position...'}
              </span>
            </div>
          )}

          {/* Position trouvée */}
          {location && !loadingLocation && (
            <div className="mb-6 bg-green-50 border-2 border-green-300 rounded-xl p-4 flex items-center gap-3">
              <MapPin className="text-green-600" size={24} />
              <div className="flex-1">
                <span className="text-lg font-bold">
                  {language === 'fr' ? 'Position détectée' : 'Position OK'}
                </span>
                <p className="text-sm text-gray-600">
                  {location.latitude.toFixed(4)}, {location.longitude.toFixed(4)}
                </p>
              </div>
            </div>
          )}

          {/* Erreur */}
          {error && (
            <div className="mb-6 bg-red-50 border-2 border-red-300 rounded-xl p-4">
              <p className="text-red-700 font-bold">{error}</p>
            </div>
          )}

          {/* Étape 1: Sélection type d'urgence */}
          {step === 'type' && (
            <div>
              <h3 className="text-2xl font-bold mb-6 text-center">
                {language === 'fr' ? 'Quelle est l\'urgence ?' : 'Urgence ?'}
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {emergencyTypes.map(type => (
                  <button
                    key={type.id}
                    onClick={() => handleEmergencyTypeSelect(type)}
                    className={`
                      bg-${type.color}-100 
                      border-4 border-${type.color}-400 
                      hover:bg-${type.color}-200 
                      rounded-xl p-6 
                      flex flex-col items-center gap-3 
                      transition-all 
                      active:scale-95
                    `}
                    style={{ 
                      backgroundColor: type.color === 'red' ? '#fee2e2' : 
                                      type.color === 'orange' ? '#ffedd5' : '#fef9c3',
                      borderColor: type.color === 'red' ? '#f87171' : 
                                  type.color === 'orange' ? '#fb923c' : '#facc15'
                    }}
                  >
                    <span className="text-6xl">{type.icon}</span>
                    <span className="text-xl font-bold text-center">{type.label}</span>
                    <span className="text-sm text-gray-600 text-center">{type.description}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Étape 2: Confirmation */}
          {step === 'confirm' && emergencyType && (
            <div className="space-y-6">
              <div className="bg-red-50 border-4 border-red-300 rounded-xl p-8 text-center">
                <span className="text-8xl">{emergencyType.icon}</span>
                <h3 className="text-3xl font-bold mt-4">{emergencyType.label}</h3>
                <p className="text-lg text-gray-700 mt-2">{emergencyType.description}</p>
              </div>

              <div className="bg-yellow-50 border-2 border-yellow-400 rounded-xl p-4">
                <p className="text-lg font-bold text-center">
                  {language === 'fr' 
                    ? '⚠️ Cliquez CONFIRMER pour envoyer l\'alerte SOS'
                    : '⚠️ Confirmer pour SOS'
                  }
                </p>
              </div>

              <div className="flex flex-col gap-4">
                <button
                  onClick={handleConfirmSOS}
                  className="bg-red-600 hover:bg-red-700 text-white px-8 py-6 rounded-xl text-2xl font-black flex items-center justify-center gap-3 shadow-lg active:scale-95 transition-all"
                >
                  <Check size={32} />
                  {language === 'fr' ? 'CONFIRMER SOS' : 'CONFIRMER'}
                </button>

                <button
                  onClick={handleBack}
                  className="bg-gray-300 hover:bg-gray-400 text-gray-800 px-8 py-4 rounded-xl text-xl font-bold"
                >
                  {language === 'fr' ? 'Annuler' : 'Annuler'}
                </button>
              </div>
            </div>
          )}

          {/* Étape 3: Envoi en cours */}
          {step === 'sending' && (
            <VisualLoader 
              message={language === 'fr' ? 'Envoi de l\'alerte SOS...' : 'Envoi SOS...'}
            />
          )}

          {/* Étape 4: Envoyé */}
          {step === 'sent' && (
            <div className="space-y-6">
              <AlertCard
                status={AlertStatus.SUCCESS}
                title={language === 'fr' ? 'SOS ENVOYÉ' : 'SOS ENVOYÉ'}
                message={language === 'fr' 
                  ? 'Les secours ont été alertés. Restez où vous êtes si possible.'
                  : 'Secours alertés. Restez sur place.'
                }
              />

              {/* Numéros d'urgence locaux */}
              <div className="bg-blue-50 border-2 border-blue-300 rounded-xl p-6">
                <h4 className="text-xl font-bold mb-4 flex items-center gap-2">
                  <Phone className="text-blue-600" />
                  {language === 'fr' ? 'Numéros d\'urgence' : 'Numéros urgence'}
                </h4>
                <div className="space-y-3">
                  <EmergencyNumberButton 
                    label={language === 'fr' ? 'Police / Gendarmerie' : 'Police'}
                    number="17"
                  />
                  <EmergencyNumberButton 
                    label={language === 'fr' ? 'Pompiers' : 'Pompiers'}
                    number="18"
                  />
                  <EmergencyNumberButton 
                    label={language === 'fr' ? 'SAMU' : 'SAMU'}
                    number="15"
                  />
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full bg-gray-600 hover:bg-gray-700 text-white px-8 py-4 rounded-xl text-xl font-bold"
              >
                {language === 'fr' ? 'Fermer' : 'Fermer'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Bouton pour appeler un numéro d'urgence
 */
const EmergencyNumberButton = ({ label, number }) => {
  return (
    <a
      href={`tel:${number}`}
      className="flex items-center justify-between bg-white border-2 border-gray-300 rounded-lg p-4 hover:bg-gray-50 active:scale-95 transition-all"
    >
      <span className="text-lg font-bold">{label}</span>
      <div className="flex items-center gap-2">
        <Phone className="text-green-600" size={24} />
        <span className="text-2xl font-black text-green-600">{number}</span>
      </div>
    </a>
  );
};

/**
 * Bouton SOS flottant (à intégrer dans App.jsx)
 */
export const FloatingSOSButton = ({ onClick, language = 'fr' }) => {
  return (
    <SOSButton onClick={onClick} />
  );
};

export default SOSModule;
