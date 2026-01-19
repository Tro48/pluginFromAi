import { useEffect, useState } from 'react';
import './CustomSelect.css';

type Option = {
  value: string | number,
  label:string
}

interface CustomSelect {
  options: Option[],
  value: any,
  onChange: (value: any) => void,
}

const CustomSelect = ({ options, value, onChange }:CustomSelect) => {
  const [showOptions, setShowOptions] = useState(false);
  const [focusedOptionIndex, setFocusedOptionIndex] = useState(-1);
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
        {selectedOption ? selectedOption.label : 'Выберите опцию'}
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
