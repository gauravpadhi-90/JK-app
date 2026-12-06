import { render } from 'preact';
import '../shared/base.css';
import './tv.css';
import { TvApp } from './App.jsx';

render(<TvApp />, document.getElementById('app'));
