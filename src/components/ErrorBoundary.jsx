import React from 'react';
import { PixelSprite } from './PixelSprite.jsx';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected rendering error.',
    };
  }

  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, errorMessage: '' });
    }
  }

  handleRetry = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <section
          role="alert"
          className="pixel-box mx-auto my-6 max-w-lg bg-[#F9FAFB] p-6 text-center dark:bg-[#24211E]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg border-2 border-[#2C241E] bg-[#FFF3D6]">
            <PixelSprite name="alert" size={28} />
          </div>
          <h2 className="mt-3 font-pixel text-xs text-[#2C241E] dark:text-[#F5E6D3]">
            SOMETHING WENT WRONG
          </h2>
          <p className="mt-2 text-xs text-[#2C241E]/80 dark:text-[#F5E6D3]/80">
            This screen hit a temporary error. Your fridge data is safe.
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="pixel-btn bg-[#6BAF5D] px-4 py-2 font-pixel-ui text-xs font-bold text-[#F9FAFB]"
            >
              RETRY SCREEN
            </button>
            {this.props.onResetToFridge ? (
              <button
                type="button"
                onClick={() => {
                  this.handleRetry();
                  this.props.onResetToFridge();
                }}
                className="pixel-btn bg-[#F5E6D3] px-4 py-2 font-pixel-ui text-xs font-bold text-[#2C241E]"
              >
                BACK TO FRIDGE
              </button>
            ) : null}
          </div>
        </section>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
