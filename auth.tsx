import React, { useState, useContext } from 'react';
import { AuthContext } from './store';
import { AuthInput, FacebookIcon, GoogleIcon } from './components';
import { AuthUser } from './types';

type AuthScreen = 'welcome' | 'login' | 'signup' | 'forgot';

export const AuthScreens: React.FC = () => {
    const [screen, setScreen] = useState<AuthScreen>('welcome');

    const renderScreen = () => {
        switch (screen) {
            case 'login': return <LoginScreen setScreen={setScreen} />;
            case 'signup': return <SignUpScreen setScreen={setScreen} />;
            case 'forgot': return <ForgotPasswordScreen setScreen={setScreen} />;
            case 'welcome':
            default:
                return <WelcomeScreen setScreen={setScreen} />;
        }
    };

    return (
        <div className="min-h-screen w-full flex items-center justify-center bg-gradient-to-br from-[#3C1053] to-[#ad5389] p-4">
           {renderScreen()}
        </div>
    );
};

const WelcomeScreen: React.FC<{setScreen: (s: AuthScreen) => void}> = ({ setScreen }) => (
    <div className="text-center text-white animate-fade-in">
        <h1 className="text-6xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-400 mb-2">MIROVA</h1>
        <p className="text-lg text-white/80 mb-8">Your All-in-One AI Companion.</p>
        <div className="space-y-4">
            <button onClick={() => setScreen('login')} className="w-64 py-3 bg-cyan-400 text-slate-900 font-bold rounded-lg shadow-lg hover:scale-105 transition-transform">
                🔑 Login
            </button>
            <button onClick={() => setScreen('signup')} className="w-64 py-3 bg-transparent border-2 border-cyan-400 text-cyan-400 font-bold rounded-lg shadow-lg hover:scale-105 transition-transform">
                🆕 Create Account
            </button>
        </div>
    </div>
);

const GoogleAccountSelector: React.FC<{ onSelect: (user: AuthUser) => void, onClose: () => void }> = ({ onSelect, onClose }) => {
    const mockAccounts: AuthUser[] = [
        { name: 'G. Vikas', email: 'vikas.developer@gmail.com' },
        { name: 'Jane Doe', email: 'jane.d@example.com' },
        { name: 'John Smith', email: 'jsmith@workplace.net' },
        { name: 'A.I. Enthusiast', email: 'enthusiast123@yahoo.com' },
    ];

    return (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center animate-fade-in" onClick={onClose}>
            <div className="bg-[#2e2e48] rounded-2xl p-6 w-full max-w-sm" onClick={e => e.stopPropagation()}>
                <h3 className="text-xl font-bold text-white text-center mb-4">Choose an account</h3>
                <div className="space-y-3">
                    {mockAccounts.map(account => (
                        <button key={account.email} onClick={() => onSelect(account)} className="w-full flex items-center gap-4 p-3 rounded-lg hover:bg-white/10 transition-colors">
                            <GoogleIcon className="w-6 h-6" />
                            <div className="text-left">
                                <p className="font-semibold text-white">{account.name}</p>
                                <p className="text-sm text-white/70">{account.email}</p>
                            </div>
                        </button>
                    ))}
                </div>
                <button onClick={onClose} className="w-full mt-4 py-2 text-cyan-400 text-sm font-semibold rounded-lg hover:bg-white/10">Cancel</button>
            </div>
        </div>
    );
};

const LoginScreen: React.FC<{setScreen: (s: AuthScreen) => void}> = ({ setScreen }) => {
    const { login } = useContext(AuthContext);
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [showGoogleAccounts, setShowGoogleAccounts] = useState(false);

    const handleLogin = () => {
        if (!email || !password) {
            setError('Please fill in all fields.');
            return;
        }
        if (!/^\S+@\S+\.\S+$/.test(email)) {
            setError('Invalid email format.');
            return;
        }
        // Mock login
        console.log('Attempting login with:', email);
        setError('');
        login({ name: email.split('@')[0], email: email });
    };
    
    const handleGoogleSelect = (user: AuthUser) => {
        console.log('Simulating Google login with:', user.email);
        setError('');
        login(user);
        setShowGoogleAccounts(false);
    };

    const handleFacebookLogin = () => {
        // Simulate Facebook login. In a real app, this would trigger the OAuth flow.
        console.log('Simulating Facebook login...');
        setError('');
        login({ name: 'Facebook User', email: 'user@facebook.com' });
    };

    return (
        <>
            {showGoogleAccounts && <GoogleAccountSelector onSelect={handleGoogleSelect} onClose={() => setShowGoogleAccounts(false)} />}
            <div className="w-full max-w-md p-8 space-y-6 bg-black/20 backdrop-blur-lg rounded-2xl ring-1 ring-white/10 text-white">
                <div className="text-center">
                    <h2 className="text-3xl font-bold">Welcome Back to MIROVA 👋</h2>
                </div>
                {error && <p className="text-red-400 text-center bg-red-900/50 p-2 rounded-md">{error}</p>}
                <div className="space-y-4">
                    <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"></path></svg>} type="email" placeholder="Enter your email address" value={email} onChange={e => setEmail(e.target.value)} isInvalid={error.includes('email')}/>
                    <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>} type="password" placeholder="Enter your password" value={password} onChange={e => setPassword(e.target.value)} isInvalid={error.includes('password')}/>
                </div>
                <button onClick={() => setScreen('forgot')} className="text-sm text-cyan-400 hover:underline">Forgot Password?</button>
                <button onClick={handleLogin} className="w-full py-3 bg-cyan-400 text-slate-900 font-bold rounded-lg shadow-lg hover:scale-105 transition-transform">Login</button>
                <div className="flex items-center gap-4">
                    <hr className="w-full border-white/20" />
                    <span className="text-white/60 text-sm">or</span>
                    <hr className="w-full border-white/20" />
                </div>
                <div className="flex gap-4">
                    <button onClick={() => setShowGoogleAccounts(true)} className="flex-1 flex items-center justify-center gap-2 py-2 bg-white text-black/80 rounded-lg hover:bg-gray-200 transition-colors"><GoogleIcon className="w-6 h-6" /> Google</button>
                    <button onClick={handleFacebookLogin} className="flex-1 flex items-center justify-center gap-2 py-2 bg-[#1877F2] text-white rounded-lg hover:bg-blue-700 transition-colors"><FacebookIcon className="w-6 h-6" /> Facebook</button>
                </div>
                <p className="text-center text-sm">Don't have an account? <button onClick={() => setScreen('signup')} className="font-bold text-cyan-400 hover:underline">Create one</button></p>
            </div>
        </>
    );
};

const SignUpScreen: React.FC<{setScreen: (s: AuthScreen) => void}> = ({ setScreen }) => {
    // ... Mock signup logic
    const handleSignup = () => {
        alert("Account created successfully! Redirecting to login...");
        setScreen('login');
    };
    
    return (
        <div className="w-full max-w-md p-8 space-y-6 bg-black/20 backdrop-blur-lg rounded-2xl ring-1 ring-white/10 text-white">
            <h2 className="text-3xl font-bold text-center">Create Your MIROVA Account ✨</h2>
             <div className="space-y-4">
                <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"></path></svg>} type="text" placeholder="Full Name" />
                <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"></path></svg>} type="email" placeholder="Email Address" />
                <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>} type="password" placeholder="Password" />
                <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>} type="password" placeholder="Confirm Password" />
            </div>
            <button onClick={handleSignup} className="w-full py-3 bg-cyan-400 text-slate-900 font-bold rounded-lg shadow-lg hover:scale-105 transition-transform">Create Account</button>
            <p className="text-center text-sm">Already have an account? <button onClick={() => setScreen('login')} className="font-bold text-cyan-400 hover:underline">Login</button></p>
        </div>
    );
};

const ForgotPasswordScreen: React.FC<{setScreen: (s: AuthScreen) => void}> = ({ setScreen }) => {
    // ... Mock forgot password logic
    const handleReset = () => {
        alert("Reset link sent successfully. Check your inbox.");
        setScreen('login');
    };
    
    return (
         <div className="w-full max-w-md p-8 space-y-6 bg-black/20 backdrop-blur-lg rounded-2xl ring-1 ring-white/10 text-white">
            <div className="text-center">
                <h2 className="text-3xl font-bold">Forgot your password?</h2>
                <p className="text-white/70 mt-2">Enter your registered email. We’ll send a reset link.</p>
            </div>
            <AuthInput icon={<svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"></path></svg>} type="email" placeholder="Enter your email address" />
            <button onClick={handleReset} className="w-full py-3 bg-cyan-400 text-slate-900 font-bold rounded-lg shadow-lg hover:scale-105 transition-transform">Send Reset Link</button>
            <p className="text-center text-sm"><button onClick={() => setScreen('login')} className="font-bold text-cyan-400 hover:underline">Back to Login</button></p>
        </div>
    );
};
