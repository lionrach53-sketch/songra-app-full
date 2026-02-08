# 🔑 SONGRA - GUIDE D'INTÉGRATION DES NOUVELLES FONCTIONNALITÉS

## Vue d'ensemble
Ce guide explique comment intégrer les nouvelles fonctionnalités prioritaires dans l'application Songra existante.

**⚠️ IMPORTANT : NE PAS ÉCRASER LE CODE EXISTANT**
- Toutes les nouvelles fonctionnalités sont **additives**
- Elles s'intègrent à l'architecture existante
- Le backend et frontend actuels continuent de fonctionner

---

## 📦 FICHIERS CRÉÉS

### Frontend (React)

#### Services
1. **`src/services/offlineService.js`**
   - Service offline-first avec IndexedDB
   - Cache local + synchronisation automatique
   - Utilisable partout dans l'app

2. **`src/services/voiceService.js`**
   - Synthèse vocale (Text-to-Speech)
   - Support multilingue (FR, Mooré, Dioula, Fulfuldé)
   - Messages pré-enregistrés pour urgences

#### Composants
3. **`src/components/Pictograms.jsx`**
   - Composants visuels pour interface simplifiée
   - Alertes colorées (🔴🟡🟢)
   - Boutons pictogrammes grands et clairs
   - Bouton SOS flottant

4. **`src/components/SimpleDiagnostic.jsx`**
   - Module de diagnostic guidé
   - Photo + 3-5 questions max
   - Conseils immédiats + escalade expert

5. **`src/components/SOSModule.jsx`**
   - Module SOS avec géolocalisation
   - Types d'urgence (accident, attaque, incendie, animal, communauté)
   - Envoi alerte + numéros d'urgence

### Backend (FastAPI)

#### Nouveaux endpoints dans `main.py`
- `POST /api/sos/alert` - Enregistrer alerte SOS
- `GET /api/sos/alerts` - Récupérer alertes (admin/expert)
- `POST /api/sync/offline` - Synchroniser données offline
- `GET /api/knowledge/offline-cache` - Cache base de connaissances

---

## 🔧 INTÉGRATION DANS App.jsx

### Étape 1 : Importer les nouveaux services et composants

Ajoutez en haut de `App.jsx` :

```jsx
import { offlineService } from './services/offlineService';
import { voiceService } from './services/voiceService';
import { FloatingSOSButton } from './components/SOSModule';
import SOSModule from './components/SOSModule';
import SimpleDiagnostic from './components/SimpleDiagnostic';
import { 
  AlertCard, 
  AlertStatus, 
  StatusIndicator 
} from './components/Pictograms';
```

### Étape 2 : Ajouter les états nécessaires

Dans le composant principal :

```jsx
const [showSOS, setShowSOS] = useState(false);
const [showDiagnostic, setShowDiagnostic] = useState(false);
const [isOnline, setIsOnline] = useState(navigator.onLine);
const [userLanguage, setUserLanguage] = useState('fr'); // ou détection auto
```

### Étape 3 : Initialiser les services au montage

```jsx
useEffect(() => {
  // Initialiser le service offline
  offlineService.initDB();
  
  // Écouter les changements de connexion
  const handleOnline = () => setIsOnline(true);
  const handleOffline = () => setIsOnline(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  // Charger la base de connaissances pour cache offline
  if (isOnline) {
    cacheKnowledgeBase();
  }
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}, []);

// Fonction pour cache la base de connaissances
const cacheKnowledgeBase = async () => {
  try {
    const response = await fetch(`${API_URL}/knowledge/offline-cache?limit=200`);
    const data = await response.json();
    await offlineService.cacheKnowledgeBase(data.items);
    console.log('✅ Base de connaissances mise en cache');
  } catch (error) {
    console.error('❌ Erreur cache:', error);
  }
};
```

### Étape 4 : Ajouter le bouton SOS flottant

Dans le JSX de retour, ajoutez :

```jsx
return (
  <div className="min-h-screen bg-gray-50">
    {/* Votre code existant */}
    
    {/* NOUVEAU : Bouton SOS flottant (toujours visible) */}
    <FloatingSOSButton 
      onClick={() => setShowSOS(true)}
      language={userLanguage}
    />
    
    {/* NOUVEAU : Modal SOS */}
    {showSOS && (
      <SOSModule
        phoneNumber={phoneNumber}
        onClose={() => setShowSOS(false)}
        language={userLanguage}
      />
    )}
    
    {/* NOUVEAU : Module Diagnostic Simplifié */}
    {showDiagnostic && (
      <SimpleDiagnostic
        onComplete={(diagnosticData) => {
          console.log('Diagnostic terminé:', diagnosticData);
          // Créer un ticket si escalade nécessaire
          if (diagnosticData.needsExpert) {
            handleCreateTicketFromDiagnostic(diagnosticData);
          }
          setShowDiagnostic(false);
        }}
        onCancel={() => setShowDiagnostic(false)}
        language={userLanguage}
      />
    )}
    
    {/* NOUVEAU : Indicateur de connexion */}
    {!isOnline && (
      <div className="fixed top-0 left-0 right-0 bg-yellow-500 text-black text-center py-2 font-bold z-40">
        📴 Mode hors ligne - Vos données seront synchronisées plus tard
      </div>
    )}
  </div>
);
```

### Étape 5 : Ajouter un bouton pour lancer le diagnostic

Dans l'écran d'accueil ou menu principal :

```jsx
<button
  onClick={() => setShowDiagnostic(true)}
  className="bg-green-500 hover:bg-green-600 text-white px-8 py-6 rounded-xl text-2xl font-bold flex items-center gap-3 shadow-lg"
>
  🌱 Diagnostic Simple
</button>
```

### Étape 6 : Créer ticket depuis diagnostic

```jsx
const handleCreateTicketFromDiagnostic = async (diagnosticData) => {
  try {
    const formData = new FormData();
    formData.append('phone_number', phoneNumber);
    formData.append('content', JSON.stringify({
      category: diagnosticData.category.id,
      answers: diagnosticData.answers,
      diagnosis: diagnosticData.result.diagnosis
    }));
    formData.append('channel', 'app');
    formData.append('category', diagnosticData.category.id);
    
    if (diagnosticData.photo) {
      formData.append('photo', diagnosticData.photo);
    }
    
    // Vérifier connexion
    if (offlineService.checkConnection()) {
      // Envoi normal
      const response = await fetch(`${API_URL}/user-messages`, {
        method: 'POST',
        body: formData
      });
      const data = await response.json();
      setTicket(data.ticket);
    } else {
      // Sauvegarder localement
      await offlineService.saveTicketLocally({
        phoneNumber,
        category: diagnosticData.category.id,
        photo: diagnosticData.photo,
        content: JSON.stringify(diagnosticData.answers)
      });
      
      // Message vocal
      await voiceService.speakPrerecorded('offline_mode', userLanguage);
    }
    
  } catch (error) {
    console.error('Erreur création ticket:', error);
  }
};
```

---

## 🎨 AMÉLIORATION DE L'INTERFACE EXISTANTE

### Ajouter boutons vocaux aux messages

Dans l'affichage des messages/conseils IA :

```jsx
<div className="flex items-center gap-2">
  <p className="text-lg">{aiResponse}</p>
  <button
    onClick={() => voiceService.speak(aiResponse, userLanguage)}
    className="bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600"
    title="Écouter"
  >
    🎧
  </button>
</div>
```

### Utiliser les nouveaux composants pictogrammes

Remplacer les alertes textuelles par :

```jsx
<AlertCard
  status={AlertStatus.WARNING}
  title="Attention !"
  message="Risque de maladie détecté"
  onListen={() => voiceService.speakAlert("Risque de maladie détecté", userLanguage)}
  onAction={() => console.log('Action')}
/>
```

---

## 🔌 BACKEND - Modifications à tester

### 1. Redémarrer le backend

```bash
cd backend
python main.py
```

### 2. Tester les nouveaux endpoints

#### Test SOS
```bash
curl -X POST http://localhost:8000/api/sos/alert \
  -H "Content-Type: application/json" \
  -d '{
    "phoneNumber": "+22670123456",
    "type": "accident",
    "location": {
      "latitude": 12.3714,
      "longitude": -1.5197,
      "accuracy": 10
    },
    "timestamp": 1707379200000,
    "urgent": true
  }'
```

#### Test Cache Offline
```bash
curl http://localhost:8000/api/knowledge/offline-cache?limit=50
```

---

## 🧪 TESTS À EFFECTUER

### Test 1 : Mode Offline
1. Désactiver le réseau (mode avion)
2. Créer un ticket
3. Vérifier qu'il est sauvegardé localement (ouvrir DevTools > Application > IndexedDB)
4. Réactiver le réseau
5. Vérifier la synchronisation automatique

### Test 2 : Messages Vocaux
1. Cliquer sur un bouton 🎧
2. Vérifier que le message est lu
3. Tester en français et autre langue

### Test 3 : Diagnostic Simple
1. Lancer le diagnostic
2. Sélectionner une catégorie
3. Prendre une photo
4. Répondre aux questions
5. Vérifier le résultat et recommandations

### Test 4 : Module SOS
1. Cliquer sur le bouton SOS (en bas à droite)
2. Autoriser la géolocalisation
3. Sélectionner un type d'urgence
4. Confirmer l'envoi
5. Vérifier l'alerte dans la base de données

### Test 5 : Pictogrammes
1. Vérifier que tous les boutons sont larges et clairs
2. Tester sur mobile (vraie taille)
3. Vérifier lisibilité sans savoir lire

---

## 📱 INTÉGRATION CAPACITOR (Mobile)

Pour activer sur Android/iOS :

```bash
cd frontend-user
npm run build
npx cap sync
npx cap open android  # ou ios
```

Permissions à ajouter dans `capacitor.config.ts` :

```typescript
{
  plugins: {
    Geolocation: {
      permissions: ["location"]
    },
    Camera: {
      permissions: ["camera", "photos"]
    }
  }
}
```

---

## 🔊 AJOUT DE VRAIS ENREGISTREMENTS AUDIO

Pour remplacer le TTS par de vrais enregistrements en langues locales :

1. Créer dossier `public/audio/`
2. Ajouter fichiers : `welcome_moore.mp3`, `sos_moore.mp3`, etc.
3. Modifier `voiceService.js` :

```javascript
async playPrerecordedAudio(messageKey, language) {
  const audio = new Audio(`/audio/${messageKey}_${language}.mp3`);
  return audio.play();
}
```

---

## 🚀 PROCHAINES ÉTAPES SUGGÉRÉES

### Court terme (1-2 semaines)
- [ ] Tester toutes les fonctionnalités localement
- [ ] Ajuster les textes selon retours terrain
- [ ] Ajouter plus de questions au diagnostic
- [ ] Enregistrer vrais messages audio en langues locales

### Moyen terme (1 mois)
- [ ] Intégration SMS Gateway (Twilio) pour envoi SMS réel
- [ ] Dashboard admin pour voir les alertes SOS
- [ ] Améliorer l'IA de diagnostic avec plus de données
- [ ] Ajouter communauté d'entraide entre paysans

### Long terme (3+ mois)
- [ ] Intégration Yingr AI, Finavi, Wassapay
- [ ] Mode USSD pour téléphones basiques
- [ ] Extension vers d'autres pays/régions
- [ ] Programme de formation des agents terrain

---

## 📞 SUPPORT

Pour questions ou problèmes :
1. Vérifier les logs console (F12)
2. Vérifier IndexedDB (DevTools > Application)
3. Tester connexion backend (`curl http://localhost:8000/health`)

---

**Version 1.0 - Février 2026**
**Songra - Assistant Digital pour l'Agriculture**
