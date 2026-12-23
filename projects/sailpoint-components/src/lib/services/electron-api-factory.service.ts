import { Injectable } from '@angular/core';
import { ElectronService } from './electron.service';
import { ElectronAPIInterface } from './electron-api.types';

/**
 * Gives typed access to the API that the Electron preload script exposes.
 */
@Injectable({
  providedIn: 'root'
})
export class ElectronApiFactoryService {
  constructor(private electronService: ElectronService) {}

  /**
   * Get the Electron API (window.electronAPI).
   */
  public getApi(): ElectronAPIInterface {
    return this.electronService.electronAPI as ElectronAPIInterface;
  }

  /**
   * Check if running in Electron environment
   */
  public get isElectron(): boolean {
    return this.electronService.isElectron;
  }
}
