/**
 * 🔑 MODULE DIAGNOSTIC SIMPLIFIÉ POUR SONGRA
 * Interface guidée par pictogrammes
 * Photo + 3-5 questions max
 * Conseils immédiats + escalade
 */

import React, { useState, useRef } from 'react';
import { Camera, X, Check, ArrowRight, ArrowLeft, Phone, User } from 'lucide-react';
import { 
  PictogramButton, 
  PictogramQuestion, 
  AlertCard, 
  AlertStatus, 
  VisualLoader,
  ProgressBar 
} from './Pictograms';
import { voiceService } from '../services/voiceService';

/**
 * Composant principal : Diagnostic Simple
 */
export const SimpleDiagnostic = ({ onComplete, onCancel, language = 'fr' }) => {
  const [step, setStep] = useState('category'); // category -> photo -> questions -> result
  const [category, setCategory] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Catégories disponibles
  const categories = [
    { 
      id: 'culture', 
      label: language === 'fr' ? 'Ma plante est malade' : 'Plante malade',
      icon: '🌱',
      color: 'green'
    },
    { 
      id: 'animal', 
      label: language === 'fr' ? 'Mon animal est malade' : 'Animal malade',
      icon: '🐄',
      color: 'orange'
    },
    { 
      id: 'sol', 
      label: language === 'fr' ? 'Problème de sol' : 'Problème sol',
      icon: '🏜️',
      color: 'yellow'
    },
    { 
      id: 'meteo', 
      label: language === 'fr' ? 'Problème météo' : 'Problème météo',
      icon: '🌧️',
      color: 'blue'
    }
  ];

  // Questions dynamiques selon catégorie
  const getQuestionsForCategory = (cat) => {
    const questionsMap = {
      culture: [
        {
          text: language === 'fr' ? 'Où est le problème ?' : 'Où problème ?',
          options: [
            { id: 'feuilles', label: language === 'fr' ? 'Feuilles' : 'Feuilles', icon: '🍃', color: 'green' },
            { id: 'tige', label: language === 'fr' ? 'Tige' : 'Tige', icon: '🌿', color: 'green' },
            { id: 'racine', label: language === 'fr' ? 'Racines' : 'Racines', icon: '🌱', color: 'yellow' },
            { id: 'fruit', label: language === 'fr' ? 'Fruits' : 'Fruits', icon: '🍎', color: 'red' }
          ]
        },
        {
          text: language === 'fr' ? 'Quelle couleur ?' : 'Quelle couleur ?',
          options: [
            { id: 'jaune', label: language === 'fr' ? 'Jaune' : 'Jaune', icon: '🟡', color: 'yellow' },
            { id: 'brun', label: language === 'fr' ? 'Brun/Noir' : 'Brun', icon: '🟤', color: 'gray' },
            { id: 'blanc', label: language === 'fr' ? 'Blanc' : 'Blanc', icon: '⚪', color: 'gray' },
            { id: 'rouge', label: language === 'fr' ? 'Rouge' : 'Rouge', icon: '🔴', color: 'red' }
          ]
        },
        {
          text: language === 'fr' ? 'Depuis quand ?' : 'Depuis quand ?',
          options: [
            { id: '1jour', label: language === 'fr' ? '1 jour' : '1 jour', icon: '1️⃣', color: 'blue' },
            { id: '1semaine', label: language === 'fr' ? '1 semaine' : '1 semaine', icon: '7️⃣', color: 'blue' },
            { id: '2semaines', label: language === 'fr' ? '2+ semaines' : '2+ semaines', icon: '🗓️', color: 'orange' }
          ]
        }
      ],
      animal: [
        {
          text: language === 'fr' ? 'Quel animal ?' : 'Quel animal ?',
          options: [
            { id: 'vache', label: language === 'fr' ? 'Vache' : 'Vache', icon: '🐄', color: 'orange' },
            { id: 'mouton', label: language === 'fr' ? 'Mouton/Chèvre' : 'Mouton', icon: '🐑', color: 'gray' },
            { id: 'poulet', label: language === 'fr' ? 'Poulet' : 'Poulet', icon: '🐔', color: 'yellow' },
            { id: 'autre', label: language === 'fr' ? 'Autre' : 'Autre', icon: '🐾', color: 'blue' }
          ]
        },
        {
          text: language === 'fr' ? 'Symptômes ?' : 'Symptômes ?',
          options: [
            { id: 'faible', label: language === 'fr' ? 'Faible' : 'Faible', icon: '😞', color: 'yellow' },
            { id: 'diarrhee', label: language === 'fr' ? 'Diarrhée' : 'Diarrhée', icon: '💧', color: 'blue' },
            { id: 'toux', label: language === 'fr' ? 'Toux' : 'Toux', icon: '🤧', color: 'orange' },
            { id: 'boite', label: language === 'fr' ? 'Boite' : 'Boite', icon: '🦵', color: 'red' }
          ]
        },
        {
          text: language === 'fr' ? 'Mange normalement ?' : 'Mange ?',
          options: [
            { id: 'oui', label: language === 'fr' ? 'Oui' : 'Oui', icon: '✅', color: 'green' },
            { id: 'non', label: language === 'fr' ? 'Non' : 'Non', icon: '❌', color: 'red' },
            { id: 'unpeu', label: language === 'fr' ? 'Un peu' : 'Un peu', icon: '⚠️', color: 'yellow' }
          ]
        }
      ],
      sol: [
        {
          text: language === 'fr' ? 'Quel problème ?' : 'Problème ?',
          options: [
            { id: 'sec', label: language === 'fr' ? 'Trop sec' : 'Sec', icon: '🏜️', color: 'yellow' },
            { id: 'humide', label: language === 'fr' ? 'Trop humide' : 'Humide', icon: '💧', color: 'blue' },
            { id: 'dur', label: language === 'fr' ? 'Trop dur' : 'Dur', icon: '🪨', color: 'gray' },
            { id: 'pauvre', label: language === 'fr' ? 'Pauvre' : 'Pauvre', icon: '📉', color: 'red' }
          ]
        }
      ],
      meteo: [
        {
          text: language === 'fr' ? 'Quel risque ?' : 'Risque ?',
          options: [
            { id: 'secheresse', label: language === 'fr' ? 'Sécheresse' : 'Sécheresse', icon: '☀️', color: 'yellow' },
            { id: 'pluie', label: language === 'fr' ? 'Trop de pluie' : 'Pluie', icon: '🌧️', color: 'blue' },
            { id: 'vent', label: language === 'fr' ? 'Vent fort' : 'Vent', icon: '💨', color: 'gray' },
            { id: 'grele', label: language === 'fr' ? 'Grêle' : 'Grêle', icon: '🧊', color: 'red' }
          ]
        }
      ]
    };

    return questionsMap[cat] || [];
  };

  const questions = category ? getQuestionsForCategory(category.id) : [];

  // Gérer la sélection de catégorie
  const handleCategorySelect = async (cat) => {
    setCategory(cat);
    setStep('photo');
    
    // Lire la catégorie sélectionnée
    const message = language === 'fr' 
      ? `Vous avez sélectionné : ${cat.label}. Prenez une photo du problème.`
      : `${cat.label}. Photo.`;
    await voiceService.speak(message, language);
  };

  // Gérer la capture de photo
  const handlePhotoCapture = (e) => {
    const file = e.target.files[0];
    if (file) {
      setPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Valider la photo et passer aux questions
  const handlePhotoValidate = async () => {
    if (!photo) return;
    
    setStep('questions');
    
    const message = language === 'fr'
      ? 'Répondez aux questions suivantes'
      : 'Questions';
    await voiceService.speak(message, language);
  };

  // Gérer une réponse
  const handleAnswer = async (answer) => {
    const newAnswers = [...answers, { question: currentQuestion, answer }];
    setAnswers(newAnswers);

    // Lire la réponse
    await voiceService.speak(answer.label, language);

    // Question suivante ou résultat
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      // Analyser et afficher le résultat
      await analyzeProblem(newAnswers);
    }
  };

  // Analyser le problème (appel backend ou logique locale)
  const analyzeProblem = async (allAnswers) => {
    setLoading(true);
    setStep('result');

    try {
      // Simulation - À remplacer par appel API backend
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Résultat simulé
      const mockResult = {
        diagnosis: language === 'fr' 
          ? 'Possible attaque de pucerons'
          : 'Pucerons',
        severity: 'warning', // danger, warning, success
        recommendations: language === 'fr' 
          ? [
              'Vérifiez le dessous des feuilles',
              'Utilisez du savon noir dilué',
              'Si problème persiste, contactez un expert'
            ]
          : [
              'Vérifier feuilles',
              'Savon noir',
              'Appeler expert si besoin'
            ],
        needsExpert: allAnswers.some(a => a.answer.id === 'non' || a.answer.id === '2semaines')
      };

      setResult(mockResult);
      
      // Lire le diagnostic
      await voiceService.speak(mockResult.diagnosis, language, 0.85);
      
    } catch (error) {
      console.error('Erreur analyse:', error);
    } finally {
      setLoading(false);
    }
  };

  // Contacter un expert
  const handleContactExpert = () => {
    if (onComplete) {
      onComplete({
        category,
        photo,
        answers,
        result,
        needsExpert: true
      });
    }
  };

  // Lire les recommandations
  const handleListenRecommendations = async () => {
    if (result && result.recommendations) {
      await voiceService.speakInstructions(result.recommendations, language, 1500);
    }
  };

  // Retour arrière
  const handleBack = () => {
    if (step === 'photo') {
      setStep('category');
      setCategory(null);
      setPhoto(null);
      setPhotoPreview(null);
    } else if (step === 'questions' && currentQuestion > 0) {
      setCurrentQuestion(currentQuestion - 1);
      setAnswers(answers.slice(0, -1));
    } else if (step === 'questions' && currentQuestion === 0) {
      setStep('photo');
      setAnswers([]);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={step !== 'category' && step !== 'result' ? handleBack : onCancel}
          className="flex items-center gap-2 px-6 py-3 bg-gray-200 rounded-lg text-lg font-bold hover:bg-gray-300"
        >
          {step !== 'category' && step !== 'result' ? <ArrowLeft /> : <X />}
          {language === 'fr' ? 'Retour' : 'Retour'}
        </button>

        {step === 'questions' && (
          <ProgressBar 
            current={currentQuestion + 1} 
            total={questions.length}
            label={language === 'fr' ? 'Questions' : 'Questions'}
          />
        )}
      </div>

      {/* Étape 1: Sélection catégorie */}
      {step === 'category' && (
        <div>
          <h2 className="text-3xl font-bold mb-8 text-center">
            {language === 'fr' ? 'Quel est le problème ?' : 'Problème ?'}
          </h2>
          <div className="grid grid-cols-2 gap-6">
            {categories.map(cat => (
              <PictogramButton
                key={cat.id}
                icon={cat.icon}
                label={cat.label}
                color={cat.color}
                onClick={() => handleCategorySelect(cat)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Étape 2: Capture photo */}
      {step === 'photo' && (
        <div className="flex flex-col items-center space-y-6">
          <h2 className="text-3xl font-bold text-center">
            {language === 'fr' ? 'Prenez une photo du problème' : 'Photo problème'}
          </h2>

          {!photoPreview ? (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="bg-blue-500 hover:bg-blue-600 text-white rounded-2xl p-12 flex flex-col items-center gap-4 shadow-xl"
            >
              <Camera size={80} />
              <span className="text-2xl font-bold">
                {language === 'fr' ? 'Prendre une photo' : 'Photo'}
              </span>
            </button>
          ) : (
            <div className="flex flex-col items-center space-y-4">
              <img 
                src={photoPreview} 
                alt="Preview" 
                className="w-full max-w-md rounded-xl border-4 border-gray-300 shadow-lg"
              />
              <div className="flex gap-4">
                <button
                  onClick={() => {
                    setPhoto(null);
                    setPhotoPreview(null);
                  }}
                  className="bg-red-500 hover:bg-red-600 text-white px-8 py-4 rounded-xl text-xl font-bold flex items-center gap-2"
                >
                  <X /> {language === 'fr' ? 'Refaire' : 'Refaire'}
                </button>
                <button
                  onClick={handlePhotoValidate}
                  className="bg-green-500 hover:bg-green-600 text-white px-8 py-4 rounded-xl text-xl font-bold flex items-center gap-2"
                >
                  <Check /> {language === 'fr' ? 'Continuer' : 'OK'}
                </button>
              </div>
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoCapture}
            className="hidden"
          />
        </div>
      )}

      {/* Étape 3: Questions */}
      {step === 'questions' && questions[currentQuestion] && (
        <PictogramQuestion
          question={questions[currentQuestion].text}
          options={questions[currentQuestion].options}
          onAnswer={handleAnswer}
        />
      )}

      {/* Étape 4: Résultat */}
      {step === 'result' && (
        <div className="space-y-6">
          {loading ? (
            <VisualLoader message={language === 'fr' ? 'Analyse en cours...' : 'Analyse...'} />
          ) : result && (
            <div className="space-y-6">
              {/* Diagnostic */}
              <AlertCard
                status={result.severity}
                title={result.diagnosis}
                message={language === 'fr' ? 'Voici ce que vous pouvez faire :' : 'À faire :'}
                onListen={handleListenRecommendations}
              />

              {/* Recommandations */}
              <div className="bg-white rounded-xl shadow-lg p-6">
                <h3 className="text-2xl font-bold mb-4">
                  {language === 'fr' ? 'Recommandations' : 'Conseils'}
                </h3>
                <ol className="space-y-3">
                  {result.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-3">
                      <span className="text-3xl font-bold text-blue-600">{index + 1}</span>
                      <span className="text-xl leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-4">
                {result.needsExpert && (
                  <button
                    onClick={handleContactExpert}
                    className="bg-orange-500 hover:bg-orange-600 text-white px-8 py-6 rounded-xl text-2xl font-bold flex items-center justify-center gap-3 shadow-lg"
                  >
                    <Phone size={32} />
                    {language === 'fr' ? 'Contacter un expert' : 'Appeler expert'}
                  </button>
                )}

                <button
                  onClick={() => {
                    setStep('category');
                    setCategory(null);
                    setPhoto(null);
                    setPhotoPreview(null);
                    setAnswers([]);
                    setCurrentQuestion(0);
                    setResult(null);
                  }}
                  className="bg-gray-600 hover:bg-gray-700 text-white px-8 py-4 rounded-xl text-xl font-bold"
                >
                  {language === 'fr' ? 'Nouveau diagnostic' : 'Nouveau'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SimpleDiagnostic;
