import { render } from 'preact';
import '../shared/base.css';
import './phone.css';
import { PhoneApp } from './App.jsx';

render(<PhoneApp />, document.getElementById('app'));
