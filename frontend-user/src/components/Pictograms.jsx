/**
 * 🔑 COMPOSANTS PICTOGRAMMES POUR SONGRA
 * Interface visuelle pour personnes peu alphabétisées
 * Très peu de texte, icônes larges, couleurs fortes
 */

import React from 'react';
import { 
  AlertTriangle, CheckCircle, AlertCircle, 
  Droplets, Bug, Sprout, Thermometer,
  CloudRain, Sun, Wind, Zap
} from 'lucide-react';

/**
 * SYSTÈME D'ALERTES VISUELLES
 * 🔴 Danger / Maladie
 * 🟡 Attention / Vigilance
 * 🟢 Normal / Tout va bien
 */

export const AlertStatus = {
  DANGER: 'danger',     // 🔴
  WARNING: 'warning',   // 🟡
  SUCCESS: 'success'    // 🟢
};

/**
 * Badge d'alerte visuel (grand, coloré, clair)
 */
export const AlertBadge = ({ status, size = 'large', onClick, children }) => {
  const colors = {
    danger: 'bg-red-500 text-white border-red-700',
    warning: 'bg-yellow-400 text-black border-yellow-600',
    success: 'bg-green-500 text-white border-green-700'
  };

  const sizes = {
    small: 'w-12 h-12 text-lg',
    medium: 'w-20 h-20 text-2xl',
    large: 'w-32 h-32 text-4xl'
  };

  const icons = {
    danger: <AlertTriangle className="w-full h-full p-4" />,
    warning: <AlertCircle className="w-full h-full p-4" />,
    success: <CheckCircle className="w-full h-full p-4" />
  };

  return (
    <div
      onClick={onClick}
      className={`
        ${colors[status]} 
        ${sizes[size]}
        rounded-full 
        border-4 
        flex items-center justify-center 
        shadow-lg 
        ${onClick ? 'cursor-pointer hover:scale-110 active:scale-95' : ''}
        transition-transform duration-200
      `}
    >
      {children || icons[status]}
    </div>
  );
};

/**
 * Carte d'alerte complète avec pictogramme
 */
export const AlertCard = ({ status, icon, title, message, onListen, onAction }) => {
  const bgColors = {
    danger: 'bg-red-50 border-red-300',
    warning: 'bg-yellow-50 border-yellow-300',
    success: 'bg-green-50 border-green-300'
  };

  return (
    <div className={`${bgColors[status]} border-4 rounded-xl p-6 shadow-lg`}>
      <div className="flex flex-col items-center space-y-4">
        {/* Badge central */}
        <AlertBadge status={status} size="large">
          {icon}
        </AlertBadge>

        {/* Titre (gros, lisible) */}
        {title && (
          <h3 className="text-2xl font-bold text-center">{title}</h3>
        )}

        {/* Message court */}
        {message && (
          <p className="text-lg text-center leading-relaxed">{message}</p>
        )}

        {/* Boutons d'action */}
        <div className="flex gap-4 mt-4">
          {onListen && (
            <button
              onClick={onListen}
              className="bg-blue-500 text-white px-8 py-4 rounded-xl text-xl font-bold hover:bg-blue-600 active:scale-95 transition-all shadow-lg flex items-center gap-2"
            >
              🎧 Écouter
            </button>
          )}

          {onAction && (
            <button
              onClick={onAction}
              className="bg-gray-700 text-white px-8 py-4 rounded-xl text-xl font-bold hover:bg-gray-800 active:scale-95 transition-all shadow-lg"
            >
              Continuer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Pictogrammes pour catégories de problèmes
 */
export const ProblemIcon = ({ type, size = 80 }) => {
  const icons = {
    maladie: <Bug size={size} className="text-red-600" />,
    ravageur: <Bug size={size} className="text-orange-600" />,
    secheresse: <Sun size={size} className="text-yellow-600" />,
    eau: <Droplets size={size} className="text-blue-600" />,
    culture: <Sprout size={size} className="text-green-600" />,
    meteo: <CloudRain size={size} className="text-gray-600" />,
    temperature: <Thermometer size={size} className="text-red-500" />,
    vent: <Wind size={size} className="text-cyan-600" />,
    urgence: <Zap size={size} className="text-red-700" />
  };

  return icons[type] || <AlertCircle size={size} />;
};

/**
 * Bouton pictogramme (gros, clair, avec icône + texte minimal)
 */
export const PictogramButton = ({ icon, label, color = 'blue', onClick, disabled = false }) => {
  const colors = {
    red: 'bg-red-500 hover:bg-red-600 active:bg-red-700',
    yellow: 'bg-yellow-400 hover:bg-yellow-500 active:bg-yellow-600 text-black',
    green: 'bg-green-500 hover:bg-green-600 active:bg-green-700',
    blue: 'bg-blue-500 hover:bg-blue-600 active:bg-blue-700',
    gray: 'bg-gray-500 hover:bg-gray-600 active:bg-gray-700',
    orange: 'bg-orange-500 hover:bg-orange-600 active:bg-orange-700'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        ${colors[color]}
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer active:scale-95'}
        text-white 
        rounded-2xl 
        p-8 
        flex flex-col items-center justify-center 
        gap-4 
        shadow-xl 
        hover:shadow-2xl 
        transition-all 
        min-w-[180px] 
        min-h-[180px]
        border-4 border-white
      `}
    >
      <div className="text-6xl">
        {icon}
      </div>
      <span className="text-2xl font-bold text-center leading-tight">
        {label}
      </span>
    </button>
  );
};

/**
 * Grille de pictogrammes (pour sélection de catégorie)
 */
export const PictogramGrid = ({ items, onSelect }) => {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-6 p-4">
      {items.map((item, index) => (
        <PictogramButton
          key={index}
          icon={item.icon}
          label={item.label}
          color={item.color}
          onClick={() => onSelect(item)}
        />
      ))}
    </div>
  );
};

/**
 * Indicateur de statut simple (rond coloré + emoji)
 */
export const StatusIndicator = ({ status, label, size = 'large' }) => {
  const config = {
    danger: { emoji: '🔴', color: 'bg-red-500', text: 'text-red-700' },
    warning: { emoji: '🟡', color: 'bg-yellow-400', text: 'text-yellow-700' },
    success: { emoji: '🟢', color: 'bg-green-500', text: 'text-green-700' }
  };

  const sizes = {
    small: 'text-4xl',
    medium: 'text-6xl',
    large: 'text-8xl'
  };

  const cfg = config[status];

  return (
    <div className="flex flex-col items-center gap-4">
      <div className={`${sizes[size]}`}>
        {cfg.emoji}
      </div>
      {label && (
        <p className={`text-2xl font-bold ${cfg.text}`}>
          {label}
        </p>
      )}
    </div>
  );
};

/**
 * Bouton SOS géant (toujours visible)
 */
export const SOSButton = ({ onClick, loading = false }) => {
  return (
    <button
      onClick={onClick}
      disabled={loading}
      className={`
        bg-red-600 
        hover:bg-red-700 
        active:bg-red-800 
        text-white 
        rounded-full 
        w-40 h-40 
        flex items-center justify-center 
        shadow-2xl 
        border-8 border-white 
        ${loading ? 'opacity-50 cursor-wait animate-pulse' : 'cursor-pointer active:scale-95'}
        transition-all 
        fixed 
        bottom-8 
        right-8 
        z-50
      `}
    >
      <div className="flex flex-col items-center">
        <span className="text-6xl font-black">SOS</span>
        {loading && <span className="text-sm mt-2">Envoi...</span>}
      </div>
    </button>
  );
};

/**
 * Question avec pictogrammes (pour diagnostic)
 */
export const PictogramQuestion = ({ question, options, onAnswer }) => {
  return (
    <div className="flex flex-col items-center space-y-6 p-6">
      {/* Question en gros */}
      <h2 className="text-3xl font-bold text-center mb-4">
        {question}
      </h2>

      {/* Options (pictogrammes cliquables) */}
      <div className="grid grid-cols-2 gap-6 w-full max-w-2xl">
        {options.map((option, index) => (
          <PictogramButton
            key={index}
            icon={option.icon}
            label={option.label}
            color={option.color || 'blue'}
            onClick={() => onAnswer(option)}
          />
        ))}
      </div>
    </div>
  );
};

/**
 * Loader visuel simple
 */
export const VisualLoader = ({ message }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 space-y-6">
      <div className="w-24 h-24 border-8 border-blue-200 border-t-blue-600 rounded-full animate-spin"></div>
      {message && (
        <p className="text-2xl font-bold text-center text-gray-700">
          {message}
        </p>
      )}
    </div>
  );
};

/**
 * Barre de progression visuelle
 */
export const ProgressBar = ({ current, total, label }) => {
  const percentage = Math.round((current / total) * 100);

  return (
    <div className="w-full p-4">
      {label && (
        <p className="text-xl font-bold mb-3 text-center">{label}</p>
      )}
      <div className="w-full bg-gray-200 rounded-full h-8 overflow-hidden border-2 border-gray-300">
        <div
          className="bg-green-500 h-full transition-all duration-500 flex items-center justify-center text-white font-bold"
          style={{ width: `${percentage}%` }}
        >
          {percentage}%
        </div>
      </div>
      <p className="text-center mt-2 text-lg text-gray-600">
        {current} / {total}
      </p>
    </div>
  );
};

export default {
  AlertBadge,
  AlertCard,
  ProblemIcon,
  PictogramButton,
  PictogramGrid,
  StatusIndicator,
  SOSButton,
  PictogramQuestion,
  VisualLoader,
  ProgressBar,
  AlertStatus
};
