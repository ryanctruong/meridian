import { Routes, Route } from 'react-router';

import Navbar from './components/Navbar/Navbar';

const App = () => {
    return (
        <div className="flex min-h-screen">
            <Navbar />
            <main className="p-4">
                <Routes>
                    <Route path="/" element={<h1 className="text-success font-casual">Hello, World!</h1>} />
                </Routes>
            </main>
        </div>

    )
}

export default App;