import React, { useState, useEffect, useMemo } from 'react';
import { initializeApp } from "firebase/app";
import { 
  getFirestore, collection, onSnapshot, addDoc, doc, 
  updateDoc, setDoc, deleteDoc, getDoc
} from "firebase/firestore";
import { 
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, 
  signInWithEmailAndPassword, signOut 
} from "firebase/auth";

// --- CONFIGURATION FIREBASE ---
const firebaseConfig = {
    apiKey: "AIzaSyA2aEDgteabQOKBZCSGDiNpsMN22gS-C7g",
    authDomain: "agricontent-pro.firebaseapp.com",
    projectId: "agricontent-pro",
    storageBucket: "agricontent-pro.firebasestorage.app",
    messagingSenderId: "856434853022",
    appId: "1:856434853022:web:6447649cf778f80a0d278f"
};

// Initialisation de Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);


// --- COMPOSANTS UTILITAIRES ---
const LoadingSpinner = () => (
    <div className="flex justify-center items-center p-4">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500"></div>
      <span className="ml-3 text-indigo-500">Génération en cours...</span>
    </div>
);

// --- COMPOSANT PRINCIPAL ---
const App = () => {
    const [user, setUser] = useState(null);
    const [userRole, setUserRole] = useState(null); 
    const [authLoading, setAuthLoading] = useState(true);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
            if (firebaseUser) {
                setUser(firebaseUser);
                const roleDocRef = doc(db, 'roles', firebaseUser.uid);
                const roleDocSnap = await getDoc(roleDocRef);
                setUserRole(roleDocSnap.exists() ? roleDocSnap.data().role.toLowerCase() : 'user');
            } else {
                setUser(null);
                setUserRole(null);
            }
            setAuthLoading(false);
        });
        return () => unsubscribe();
    }, []);

    if (authLoading) {
        return <div className="min-h-screen bg-slate-100 flex items-center justify-center text-indigo-500 font-bold">Chargement...</div>;
    }

    if (!user) {
        return <LoginScreen />;
    }

    return <AppScreen user={user} userRole={userRole} onLogout={() => signOut(auth)} />;
};

// --- ECRAN DE CONNEXION ---
const LoginScreen = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            if (isLogin) {
                await signInWithEmailAndPassword(auth, email, password);
            } else {
                const userCredential = await createUserWithEmailAndPassword(auth, email, password);
                await setDoc(doc(db, 'roles', userCredential.user.uid), { role: 'admin' });
            }
        } catch (err) {
            setError("L'email ou le mot de passe est incorrect.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-100 flex flex-col justify-center items-center p-4">
            <div className="w-full max-w-sm mx-auto bg-white rounded-2xl shadow-xl p-8">
                <h1 className="text-3xl font-bold text-slate-800 mb-2 text-center">The Content Pilot</h1>
                <p className="text-center text-slate-500 mb-6">Connectez-vous pour piloter votre contenu.</p>
                <form onSubmit={handleSubmit} className="space-y-6">
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" required className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" required className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500" />
                    {error && <p className="text-red-500 text-sm text-center">{error}</p>}
                    <button type="submit" disabled={loading} className="w-full px-6 py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-300 disabled:bg-slate-400 transition-colors">
                        {loading ? 'Chargement...' : (isLogin ? 'Se Connecter' : "S'inscrire")}
                    </button>
                </form>
                <button onClick={() => setIsLogin(!isLogin)} className="mt-6 text-sm text-center w-full text-indigo-600 hover:underline">
                    {isLogin ? 'Pas de compte ? Créer un compte' : 'Déjà un compte ? Se connecter'}
                </button>
            </div>
        </div>
    );
};


// --- COMPOSANTS DE L'INTERFACE ---
const Sidebar = ({ currentView, navigate, userRole }) => {
    const navItems = [
        { id: 'dashboard', label: 'Contenus', icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg> },
        { id: 'calendar', label: 'Calendrier', icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg> },
        { id: 'performance', label: 'Performance', icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg> },
        { id: 'products', label: 'Catalogue', icon: <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" /></svg>, adminOnly: true },
    ];

    return (
        <aside className="w-64 flex-shrink-0 bg-white border-r border-slate-200 flex flex-col">
            <div className="h-16 flex items-center justify-center px-4 border-b border-slate-200">
                 <h1 className="text-xl font-bold text-slate-800 truncate">The Content Pilot</h1>
            </div>
            <nav className="flex-1 px-4 py-6 space-y-2">
                {navItems.map(item => {
                    if (item.adminOnly && userRole !== 'admin') {
                        return null;
                    }
                    const isActive = currentView === item.id;
                    return (
                        <button 
                            key={item.id} 
                            onClick={() => navigate(item.id)}
                            className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'}`}
                        >
                            {item.icon}
                            <span className="font-semibold">{item.label}</span>
                        </button>
                    )
                })}
            </nav>
        </aside>
    )
}

const Header = ({ user, userRole, onLogout }) => {
    return (
        <header className="h-16 flex-shrink-0 bg-white border-b border-slate-200 flex justify-end items-center px-8">
            <div className="flex items-center">
                <span className="text-sm text-slate-600 mr-3 hidden sm:block">
                    {user.email} {userRole === 'admin' && <span className="font-semibold text-indigo-600">(admin)</span>}
                </span>
                <button onClick={onLogout} title="Se déconnecter" className="p-2 rounded-full text-slate-500 hover:bg-slate-100 hover:text-indigo-600 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
                </button>
            </div>
        </header>
    )
}


// --- ECRAN PRINCIPAL DE L'APPLICATION ---
const AppScreen = ({ user, userRole, onLogout }) => {
  const [contents, setContents] = useState([]);
  const [productDatabase, setProductDatabase] = useState([]);
  const [view, setView] = useState('dashboard');
  const [editingContent, setEditingContent] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [showPerformanceModal, setShowPerformanceModal] = useState(null);

  useEffect(() => {
    const unsubscribeContents = onSnapshot(collection(db, "contents"), (snapshot) => {
      const contentsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setContents(contentsData.sort((a, b) => new Date(b.date) - new Date(a.date)));
    });
    
    const unsubscribeProducts = onSnapshot(collection(db, "products"), (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setProductDatabase(productsData);
    });

    return () => {
      unsubscribeContents();
      unsubscribeProducts();
    };
  }, []);

  const navigate = (newView, contentToEdit = null) => {
    setView(newView);
    setEditingContent(contentToEdit);
  };
  
  const handleContentUpdate = async (newContent) => { if (newContent.id) { await setDoc(doc(db, "contents", newContent.id), newContent, { merge: true }); } else { await addDoc(collection(db, "contents"), newContent); } navigate('dashboard'); };
  const handleDeleteContent = async (id) => { await deleteDoc(doc(db, "contents", id)); setShowDeleteConfirm(null); };
  const handlePerformanceUpdate = async (contentId, performanceData) => { await updateDoc(doc(db, "contents", contentId), { performance: performanceData }); setShowPerformanceModal(null);};
  const handleAddProduct = async (productData) => { const newId = productData.name.toLowerCase().replace(/\s+/g, '_').replace(/[^\w-]+/g, '') + `_${Date.now()}`; await setDoc(doc(db, "products", newId), { ...productData, id: newId });};
  const handleUpdateProduct = async (productId, productData) => { await updateDoc(doc(db, "products", productId), productData); };
  const handleDeleteProduct = async (productId) => { if (window.confirm("Êtes-vous sûr de vouloir supprimer ce produit ? Cette action est irréversible.")) { await deleteDoc(doc(db, "products", productId)); } };

  return (
    <div className="flex h-screen bg-slate-100 font-sans text-slate-800">
      <Sidebar currentView={view} navigate={navigate} userRole={userRole} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header user={user} userRole={userRole} onLogout={onLogout} />
        <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-8">
          
          {view === 'dashboard' && <Dashboard user={user} userRole={userRole} contents={contents} navigate={navigate} onDelete={setShowDeleteConfirm} />}
          {view === 'generator' && <ContentGenerator user={user} productDatabase={productDatabase} onContentSubmit={handleContentUpdate} existingContent={editingContent} onBack={() => navigate('dashboard')} />}
          {view === 'calendar' && <EditorialCalendar contents={contents} navigate={navigate} />}
          {view === 'performance' && <PerformanceDashboard contents={contents} onOpenModal={setShowPerformanceModal} />}
          {view === 'products' && userRole === 'admin' && <ProductDashboard 
              productDatabase={productDatabase} 
              onAdd={handleAddProduct}
              onUpdate={handleUpdateProduct}
              onDelete={handleDeleteProduct}
          />}

        </main>
      </div>

      {showDeleteConfirm && ( <div className="fixed inset-0 bg-black bg-opacity-50 z-30 flex items-center justify-center p-4"><div className="bg-white p-6 rounded-lg shadow-xl w-full max-w-md"><h3 className="text-lg font-bold text-slate-800">Confirmer la suppression</h3><p className="my-4 text-slate-600">Êtes-vous sûr de vouloir supprimer ceci définitivement ?</p><div className="flex justify-end space-x-4"><button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 font-semibold text-slate-800">Annuler</button><button onClick={() => handleDeleteContent(showDeleteConfirm)} className="px-4 py-2 rounded-lg bg-red-600 text-white hover:bg-red-700 font-semibold">Supprimer</button></div></div></div>)}
      {showPerformanceModal && ( <PerformanceModal content={showPerformanceModal} onClose={() => setShowPerformanceModal(null)} onSave={handlePerformanceUpdate} />)}
    </div>
  );
};


// --- VUES PRINCIPALES (COMPOSANTS ENFANTS) ---
const Dashboard = ({ user, userRole, contents, navigate, onDelete }) => {
    const copyToClipboard = (text) => {
      navigator.clipboard.writeText(text.replace(/(\*\*|`|✅)/g, "").trim()).then(() => alert('Contenu copié !'));
    };
    return (
      <>
        <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
          <h2 className="text-3xl font-bold text-slate-900">Tableau de Bord</h2>
          <button onClick={() => navigate('generator')} className="w-full md:w-auto px-5 py-3 text-base font-semibold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-300 transition-all transform hover:scale-105 shadow-lg">
              + Nouveau Contenu
          </button>
        </div>
        <div className="space-y-4">
            {contents.length > 0 ? contents.map(content => (
              <ContentCard key={content.id} content={content} user={user} userRole={userRole} onCopy={copyToClipboard} onEdit={() => navigate('generator', content)} onDelete={onDelete} />
            )) : <div className="text-center text-slate-500 py-20 bg-white rounded-lg shadow-sm"><h3 className="text-xl font-semibold">Votre tableau de bord est vide.</h3><p className="mt-2">Cliquez sur "+ Nouveau Contenu" pour commencer à piloter votre communication !</p></div>}
        </div>
      </>
    );
};

const ContentCard = ({ content, user, userRole, onCopy, onEdit, onDelete }) => {
    const formattedCreationDate = new Date(content.date).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const formattedPublishDate = content.publishDate ? new Date(content.publishDate).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' }) : null;
    const canManage = userRole === 'admin' || content.authorId === user.uid;
    return (
        <div className="bg-white rounded-lg shadow-md overflow-hidden transition-shadow duration-300 hover:shadow-xl">
            <div className="p-5">
                <div><h3 className="text-xl font-bold text-slate-800">{content.title}</h3><p className="text-sm text-slate-500 mt-1">Créé par: {content.authorEmail} | Le {formattedCreationDate}</p>{formattedPublishDate && <p className="text-sm font-semibold text-indigo-600 mt-1">🗓️ Publication prévue le : {formattedPublishDate}</p>}</div>
                <div className="prose prose-sm max-w-none mt-4 text-slate-700" dangerouslySetInnerHTML={{ __html: content.text.replace(/\n/g, '<br/>') }} />
                <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-end space-x-2">
                    <button onClick={() => onCopy(content.text)} className="px-4 py-2 text-sm font-semibold text-white bg-blue-500 rounded-lg hover:bg-blue-600 transition-colors">Copier</button>
                    {canManage && (<>
                         <button onClick={onEdit} className="px-4 py-2 text-sm font-semibold text-slate-700 bg-slate-200 rounded-lg hover:bg-slate-300 transition-colors">Modifier</button>
                         <button onClick={() => onDelete(content.id)} className="px-4 py-2 text-sm font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors">Supprimer</button>
                    </>)}
                </div>
            </div>
        </div>
    );
};

const ContentGenerator = ({ user, onContentSubmit, existingContent, onBack, productDatabase }) => {
    const [selectedProducts, setSelectedProducts] = useState(existingContent?.products || []);
    const [brief, setBrief] = useState(existingContent?.brief || '');
    const [publishDate, setPublishDate] = useState(existingContent?.publishDate ? existingContent.publishDate.split('T')[0] : '');
    const [generatedText, setGeneratedText] = useState(existingContent?.text || '');
    const [isLoading, setIsLoading] = useState(false);
    const handleProductToggle = (product) => { setSelectedProducts(prev => prev.find(p => p.id === product.id) ? prev.filter(p => p.id !== product.id) : [...prev, product] ); };
    const generateContent = async () => { if (selectedProducts.length === 0) { alert("Veuillez sélectionner au moins un produit."); return; } setIsLoading(true); setGeneratedText(''); const productDetails = selectedProducts.map(p => `Produit: ${p.name} (${p.type}, ${p.category}). Points clés: ${p.keyPoints.join(', ')}`).join('\n'); const systemPrompt = `Tu es un expert en communication. Ta mission est de rédiger un post prêt à l'emploi pour les réseaux sociaux (Facebook, LinkedIn). Le ton doit être professionnel, encourageant et mettre en avant les bénéfices concrets. Rédige le post directement, sans introduction. Le post doit inclure : 1. Un titre percutant avec emojis. 2. Un corps de texte fluide qui explique les avantages des produits sélectionnés. 3. Un "Conseil Pro" qui donne une astuce. 4. Une conclusion qui incite à l'action. 5. Des hashtags pertinents. N'utilise PAS de markdown.`; const userQuery = `Génère un post basé sur les produits suivants:\n${productDetails}\n\nInstructions complémentaires: ${brief}`; const apiKey = process.env.REACT_APP_GEMINI_API_KEY; const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash-latest:generateContent?key=${apiKey}`; try { const response = await fetch(apiUrl, { method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({ contents: [{ parts: [{ text: userQuery }] }], systemInstruction: { parts: [{ text: systemPrompt }]}})}); if (!response.ok) { throw new Error(`API error: ${response.status}`); } const result = await response.json(); const text = result.candidates?.[0]?.content?.parts?.[0]?.text || "Désolé, une erreur est survenue."; setGeneratedText(text); } catch (error) { setGeneratedText(`Erreur de connexion à l'IA: ${error.message}.`); } finally { setIsLoading(false); } };
    const handleSubmit = (e) => { e.preventDefault(); const contentData = { title: selectedProducts.length > 0 ? `Contenu pour ${selectedProducts.map(p => p.name).join(' & ')}` : "Nouveau Contenu", authorEmail: user.email, authorId: user.uid, date: new Date().toISOString(), products: selectedProducts.map(({id, name}) => ({id, name})), brief: brief, text: generatedText, publishDate: publishDate ? new Date(publishDate).toISOString() : null, performance: existingContent?.performance || { likes: 0, shares: 0, comments: 0 } }; if(existingContent?.id) { contentData.id = existingContent.id; } onContentSubmit(contentData); };
    const categories = [...new Set(productDatabase.map(p => p.category))].sort();
    return (
        <div>
            <button onClick={onBack} className="mb-6 px-4 py-2 text-sm font-medium text-slate-700 bg-white rounded-lg hover:bg-slate-50 border">&larr; Retour au Tableau de Bord</button>
            <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white p-6 rounded-lg shadow-md space-y-6">
                    <div><h2 className="text-2xl font-bold mb-4 text-slate-800">1. Sélection des Produits</h2><div className="space-y-4 max-h-96 overflow-y-auto pr-2">{productDatabase.length === 0 ? <p className="text-slate-500">Le catalogue est vide. L'administrateur doit en ajouter.</p> : categories.map(category => (<div key={category}><h3 className="font-semibold text-lg text-indigo-600 mb-2 sticky top-0 bg-white py-1">{category}</h3><div className="grid grid-cols-2 sm:grid-cols-3 gap-2">{productDatabase.filter(p => p.category === category).map(product => (<button type="button" key={product.id} onClick={() => handleProductToggle(product)} className={`p-2 text-sm text-left rounded-md border-2 transition-all ${selectedProducts.find(p => p.id === product.id) ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-slate-100 border-slate-200 hover:border-indigo-300'}`}>{product.name}</button>))}</div></div>))}</div></div>
                    <div><h2 className="text-2xl font-bold mb-4 text-slate-800">2. Instructions</h2><div className="space-y-4"><textarea value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Briefing optionnel (Ex: Mettre l'accent sur la saison des pluies...)" className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500" rows="3"></textarea><div><label htmlFor="publishDate" className="block text-sm font-medium text-slate-700 mb-1">Date de publication (optionnel)</label><input type="date" id="publishDate" value={publishDate} onChange={(e) => setPublishDate(e.target.value)} className="w-full p-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500"/></div></div></div>
                    <button type="button" onClick={generateContent} disabled={isLoading || selectedProducts.length === 0} className="w-full py-3 text-lg font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 focus:outline-none focus:ring-4 focus:ring-indigo-300 disabled:bg-slate-400 transition-colors">{isLoading ? 'Génération...' : 'Générer le Contenu'}</button>
                </div>
                <div className="bg-white p-6 rounded-lg shadow-md flex flex-col">
                    <h2 className="text-2xl font-bold mb-4 text-slate-800">3. Résultat</h2>
                    {isLoading && <LoadingSpinner />}
                    <div className="prose prose-sm max-w-none flex-grow h-96 overflow-y-auto border border-slate-200 rounded-lg p-4" dangerouslySetInnerHTML={{ __html: generatedText.replace(/\n/g, '<br/>') }} />
                    <button type="submit" disabled={!generatedText || isLoading} className="w-full mt-6 py-3 text-lg font-semibold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-300 disabled:bg-slate-400 transition-colors">{existingContent ? 'Mettre à jour le Contenu' : 'Enregistrer le Contenu'}</button>
                </div>
            </form>
        </div>
    );
};
const EditorialCalendar = ({ contents, navigate }) => { const [currentDate, setCurrentDate] = useState(new Date()); const startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1); startDate.setDate(startDate.getDate() - (startDate.getDay() === 0 ? 6 : startDate.getDay() - 1)); const days = Array.from({ length: 42 }, (_, i) => { const day = new Date(startDate); day.setDate(day.getDate() + i); return day; }); const goToPreviousMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1)); const goToNextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1)); const isSameDay = (a, b) => a.toISOString().split('T')[0] === b.toISOString().split('T')[0]; return (<div><div className="flex justify-between items-center mb-6"><h2 className="text-3xl font-bold text-slate-900">Calendrier Éditorial</h2><div className="flex items-center space-x-2"><button onClick={goToPreviousMonth} className="p-2 rounded-full bg-white hover:bg-slate-100 transition-colors"><svg className="h-5 w-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg></button><h3 className="text-xl font-semibold w-48 text-center capitalize">{currentDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h3><button onClick={goToNextMonth} className="p-2 rounded-full bg-white hover:bg-slate-100 transition-colors"><svg className="h-5 w-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg></button></div></div><div className="bg-white rounded-lg shadow-md overflow-hidden"><div className="grid grid-cols-7 text-center font-bold text-slate-600 border-b">{['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'].map(dayName => (<div key={dayName} className="py-3">{dayName}</div>))}</div><div className="grid grid-cols-7 h-[70vh]">{days.map((d, index) => { const isCurrentMonth = d.getMonth() === currentDate.getMonth(); const contentsForDay = contents.filter(c => c.publishDate && isSameDay(new Date(c.publishDate), d)); return (<div key={index} className={`border-r border-b p-2 flex flex-col ${isCurrentMonth ? 'bg-white' : 'bg-slate-50 text-slate-400'} transition-colors duration-300 overflow-y-auto`}><span className="font-bold">{d.getDate()}</span><div className="mt-1 space-y-1 flex-grow">{contentsForDay.map(content => (<div key={content.id} onClick={() => navigate('generator', content)} className={`p-1.5 rounded-md text-xs cursor-pointer hover:shadow-md transition-shadow border-l-4 bg-indigo-100 text-indigo-800 border-indigo-500`}><p className="font-semibold truncate">{content.title}</p></div>))}</div></div>)})}</div></div></div>);};
const PerformanceDashboard = ({ contents, onOpenModal }) => { const sortedContents = useMemo(() => contents.sort((a,b) => new Date(b.date) - new Date(a.date)), [contents]); const totalLikes = useMemo(() => contents.reduce((acc, curr) => acc + (curr.performance?.likes || 0), 0), [contents]); const totalShares = useMemo(() => contents.reduce((acc, curr) => acc + (curr.performance?.shares || 0), 0), [contents]); const totalComments = useMemo(() => contents.reduce((acc, curr) => acc + (curr.performance?.comments || 0), 0), [contents]); return (<div><h2 className="text-3xl font-bold text-slate-900 mb-6">Tableau de Performance</h2><div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"><div className="bg-white p-6 rounded-lg shadow-md text-center"><h3 className="text-4xl font-bold text-indigo-600">{totalLikes}</h3><p className="text-slate-600 mt-1">Total J'aime</p></div><div className="bg-white p-6 rounded-lg shadow-md text-center"><h3 className="text-4xl font-bold text-indigo-600">{totalShares}</h3><p className="text-slate-600 mt-1">Total Partages</p></div><div className="bg-white p-6 rounded-lg shadow-md text-center"><h3 className="text-4xl font-bold text-indigo-600">{totalComments}</h3><p className="text-slate-600 mt-1">Total Commentaires</p></div></div><div className="bg-white rounded-lg shadow-md overflow-x-auto"><table className="min-w-full divide-y divide-slate-200"><thead className="bg-slate-50"><tr><th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Titre</th><th className="px-6 py-3 text-left text-xs font-medium text-slate-500 uppercase">Date</th><th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">J'aime</th><th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Partages</th><th className="px-6 py-3 text-center text-xs font-medium text-slate-500 uppercase">Comm.</th><th></th></tr></thead><tbody className="bg-white divide-y divide-slate-200">{sortedContents.map(content => (<tr key={content.id}><td className="px-6 py-4"><div className="text-sm font-medium text-slate-900 truncate max-w-xs">{content.title}</div></td><td className="px-6 py-4 text-sm text-slate-500">{new Date(content.date).toLocaleDateString('fr-FR')}</td><td className="px-6 py-4 text-sm text-center font-bold text-slate-700">{content.performance?.likes || 0}</td><td className="px-6 py-4 text-sm text-center font-bold text-slate-700">{content.performance?.shares || 0}</td><td className="px-6 py-4 text-sm text-center font-bold text-slate-700">{content.performance?.comments || 0}</td><td className="px-6 py-4 text-sm font-medium"><button onClick={() => onOpenModal(content)} className="text-indigo-600 hover:text-indigo-900">Mettre à jour</button></td></tr>))}</tbody></table>{contents.length === 0 && <p className="text-center text-slate-500 py-10">Aucun contenu créé pour le moment.</p>}</div></div>);};
const PerformanceModal = ({ content, onClose, onSave }) => { const [likes, setLikes] = useState(content.performance?.likes || ''); const [shares, setShares] = useState(content.performance?.shares || ''); const [comments, setComments] = useState(content.performance?.comments || ''); const handleSave = () => { onSave(content.id, { likes: Number(likes) || 0, shares: Number(shares) || 0, comments: Number(comments) || 0 });}; return (<div className="fixed inset-0 bg-black bg-opacity-60 z-30 flex items-center justify-center p-4"><div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-md"><h3 className="text-2xl font-bold mb-2 text-slate-800">Mettre à jour les performances</h3><p className="text-slate-600 mb-6 truncate">Pour : <span className="font-semibold">{content.title}</span></p><div className="space-y-4"><div><label htmlFor="likes" className="block text-sm font-medium text-slate-700">J'aime</label><input type="number" id="likes" value={likes} onChange={e => setLikes(e.target.value)} className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-indigo-500"/></div><div><label htmlFor="shares" className="block text-sm font-medium text-slate-700">Partages</label><input type="number" id="shares" value={shares} onChange={e => setShares(e.target.value)} className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-indigo-500"/></div><div><label htmlFor="comments" className="block text-sm font-medium text-slate-700">Commentaires</label><input type="number" id="comments" value={comments} onChange={e => setComments(e.target.value)} className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-indigo-500"/></div></div><div className="flex justify-end space-x-4 mt-8"><button onClick={onClose} className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 font-semibold text-slate-800">Annuler</button><button onClick={handleSave} className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 font-semibold">Enregistrer</button></div></div></div>);};
const ProductDashboard = ({ productDatabase, onAdd, onUpdate, onDelete }) => { const [isModalOpen, setIsModalOpen] = useState(false); const [editingProduct, setEditingProduct] = useState(null); const categories = [...new Set(productDatabase.map(p => p.category))].sort(); const openModal = (product = null) => { setEditingProduct(product); setIsModalOpen(true); }; const closeModal = () => { setIsModalOpen(false); setEditingProduct(null); }; const handleSave = (productData) => { if (editingProduct) { onUpdate(editingProduct.id, productData); } else { onAdd(productData); } closeModal(); }; return (<div><div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4"><h2 className="text-3xl font-bold text-slate-900">Gestion du Catalogue</h2><button onClick={() => openModal()} className="w-full md:w-auto px-5 py-3 text-base font-semibold text-white bg-emerald-500 rounded-lg hover:bg-emerald-600 focus:outline-none focus:ring-4 focus:ring-emerald-300 shadow-lg">+ Ajouter un Produit</button></div>{productDatabase.length === 0 ? <p className="text-center text-slate-500 py-10 bg-white rounded-lg shadow-sm">Le catalogue est vide. Cliquez sur "Ajouter un Produit" pour commencer.</p> : <div className="space-y-6">{categories.map(category => (<div key={category}><h3 className="text-2xl font-bold text-indigo-600 mb-3">{category}</h3><div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{productDatabase.filter(p => p.category === category).map(product => (<div key={product.id} className="bg-white p-4 rounded-lg shadow-md flex flex-col justify-between"><div><h4 className="font-bold text-lg text-slate-800">{product.name} <span className="text-sm font-normal text-slate-500">({product.brand})</span></h4><p className="text-sm text-slate-600 mb-2">{product.type}</p><ul className="list-disc list-inside text-sm space-y-1 text-slate-700">{product.keyPoints.map((point, index) => <li key={index}>{point}</li>)}</ul></div><div className="flex justify-end space-x-2 mt-4"><button onClick={() => openModal(product)} className="text-sm font-medium text-indigo-600 hover:underline">Modifier</button><button onClick={() => onDelete(product.id)} className="text-sm font-medium text-red-600 hover:underline">Supprimer</button></div></div>))}</div></div>))}</div>}{isModalOpen && <ProductFormModal product={editingProduct} onSave={handleSave} onClose={closeModal} />}</div>);};
const ProductFormModal = ({ product, onSave, onClose }) => { const [name, setName] = useState(product?.name || ''); const [category, setCategory] = useState(product?.category || ''); const [brand, setBrand] = useState(product?.brand || ''); const [type, setType] = useState(product?.type || ''); const [keyPoints, setKeyPoints] = useState(product?.keyPoints?.join('\n') || ''); const handleSubmit = (e) => { e.preventDefault(); const productData = { name, category, brand, type, keyPoints: keyPoints.split('\n').filter(point => point.trim() !== '') }; onSave(productData); }; return (<div className="fixed inset-0 bg-black bg-opacity-60 z-30 flex items-center justify-center p-4"><div className="bg-white p-8 rounded-lg shadow-xl w-full max-w-lg"><h3 className="text-2xl font-bold mb-6 text-slate-800">{product ? 'Modifier le Produit' : 'Ajouter un Produit'}</h3><form onSubmit={handleSubmit} className="space-y-4"><div className="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label htmlFor="name" className="block text-sm font-medium text-slate-700">Nom</label><input type="text" id="name" value={name} onChange={e => setName(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500"/></div><div><label htmlFor="category" className="block text-sm font-medium text-slate-700">Catégorie</label><input type="text" id="category" value={category} onChange={e => setCategory(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500"/></div><div><label htmlFor="brand" className="block text-sm font-medium text-slate-700">Marque</label><input type="text" id="brand" value={brand} onChange={e => setBrand(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500"/></div><div><label htmlFor="type" className="block text-sm font-medium text-slate-700">Type</label><input type="text" id="type" value={type} onChange={e => setType(e.target.value)} required className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500"/></div></div><div><label htmlFor="keyPoints" className="block text-sm font-medium text-slate-700">Points Clés (un par ligne)</label><textarea id="keyPoints" rows="5" value={keyPoints} onChange={e => setKeyPoints(e.target.value)} className="mt-1 w-full p-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-indigo-500" placeholder="Point clé 1&#10;Point clé 2"></textarea></div><div className="flex justify-end space-x-4 pt-4"><button type="button" onClick={onClose} className="px-4 py-2 rounded-lg bg-slate-200 hover:bg-slate-300 font-semibold text-slate-800">Annuler</button><button type="submit" className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 font-semibold">Enregistrer</button></div></form></div></div>);};

export default App;