import { useEffect, useState } from 'react';
import './CustomSelect.css';

type Option = {
  value: string | number,
  label:string
}

interface CustomSelect {
  type?: 'text' | 'textXl' | 'code',
  value: any,
  onChange: (value: any) => void,
}

const CustomSelect = ({ type = 'text', value, onChange }:CustomSelect) => {
  const [showOptions, setShowOptions] = useState(false);
  const [focusedOptionIndex, setFocusedOptionIndex] = useState(-1);
  const options: Option[] = type === 'textXl' ? [
    {value: 16, label:'16px'},
    {value: 24, label:'24px'},
    {value: 28, label:'28px'},
    {value: 32, label:'32px'},
    {value: 36, label:'36px'},
    {value: 48, label:'48px'},
  ] : type === 'code'? [
    {value: 'number', label:'Текст или числа'},
    {value: 'datamatrix', label:'Datamatrix'},
    {value: 'ean8', label:'Ean-8'},
    {value: 'ean13', label:'Ean-13'},
    {value: 'code128', label:'Ean-128'},
  ]:[
    {value: 8, label:'8px'},
    {value: 12, label:'12px'},
    {value: 14, label:'14px'},
    {value: 16, label:'16px'},
    {value: 18, label:'18px'},
    {value: 24, label:'24px'},
  ];
  // Синхронизируем фокус при открытии
  useEffect(() => {
    if (showOptions) {
      setFocusedOptionIndex(-1);
    }
  }, [showOptions]);

  const handleSelect = (option:Option) => {
    if (option) {
      onChange(option.value); // Передаём только value (как в стандартном <select>)
    }
    setShowOptions(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      setFocusedOptionIndex((prevIndex) => (prevIndex + 1) % options.length);
    } else if (e.key === 'ArrowUp') {
      setFocusedOptionIndex((prevIndex) => (prevIndex - 1 + options.length) % options.length);
    } else if (e.key === 'Enter' && focusedOptionIndex >= 0) {
      handleSelect(options[focusedOptionIndex]);
    } else if (e.key === 'Escape') {
      setShowOptions(false);
    }
  };

  // Находим выбранный элемент по value
  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div
      className="custom-select"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <div
        className="select-box"
        onClick={() => setShowOptions(true)}
        role="button"
        aria-haspopup="listbox"
        aria-expanded={showOptions}
      >
        {selectedOption ? selectedOption.label : value}
      </div>
      <div
        className={`options-container ${showOptions ? 'show' : ''}`}
      >
        <div className="options">
          {options.map((option, index) => (
            <div
              key={option.value}
              className={`option ${index === focusedOptionIndex ? 'focused' : ''} ${option.value === value ? 'selected' : ''}`}
              onClick={() => handleSelect(option)}
              role="option"
              aria-selected={option.value === value}
            >
              {option.label}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CustomSelect;
