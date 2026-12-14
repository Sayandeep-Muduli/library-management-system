import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Books from './pages/Books';
import BookDetails from './pages/BookDetails';
import Copies from './pages/Copies';
import Authors from './pages/Authors';
import Publishers from './pages/Publishers';
import Categories from './pages/Categories';
import Members from './pages/Members';
import MemberDetails from './pages/MemberDetails';
import Librarians from './pages/Librarians';
import Loans from './pages/Loans';
import Reservations from './pages/Reservations';
import Fines from './pages/Fines';
import NotFound from './pages/NotFound';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="books" element={<Books />} />
          <Route path="books/:id" element={<BookDetails />} />
          <Route path="copies" element={<Copies />} />
          <Route path="authors" element={<Authors />} />
          <Route path="publishers" element={<Publishers />} />
          <Route path="categories" element={<Categories />} />
          <Route path="members" element={<Members />} />
          <Route path="members/:id" element={<MemberDetails />} />
          <Route path="librarians" element={<Librarians />} />
          <Route path="loans" element={<Loans />} />
          <Route path="reservations" element={<Reservations />} />
          <Route path="fines" element={<Fines />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
